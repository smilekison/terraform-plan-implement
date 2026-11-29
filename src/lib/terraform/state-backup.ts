export interface StateResourceSummary {
  address: string;
  mode: string;
  type: string;
  provider: string;
  instances: number;
  instanceAddresses: string[];
}

export interface StateInspection {
  stateSchemaVersion: number;
  terraformVersion: string | null;
  lineage: string | null;
  serial: number;
  resourceCount: number;
  instanceCount: number;
  resources: StateResourceSummary[];
}

export interface StateManifest {
  schemaVersion: 1;
  createdAt: string;
  filename: string;
  bytes: number;
  sha256: string;
  source: "user-supplied-backup";
  integrityVerified: boolean;
  inspection?: StateInspection;
}

function validateInput(filename: string, bytes: Uint8Array): void {
  if (!/^[-A-Za-z0-9_. ]+\.tfstate(\.backup)?$/.test(filename)) {
    throw new Error("Only Terraform state backup filenames are accepted.");
  }
  if (bytes.byteLength === 0 || bytes.byteLength > 50 * 1024 * 1024) {
    throw new Error("State backup must be between 1 byte and 50 MB.");
  }
}

async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes.slice().buffer as ArrayBuffer);
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatInstanceAddress(resourceAddress: string, instance: unknown): string {
  if (!isRecord(instance)) return resourceAddress;
  const key = instance.index_key;
  if (typeof key === "number" && Number.isInteger(key)) return resourceAddress + "[" + key + "]";
  if (typeof key === "string") return resourceAddress + "[" + JSON.stringify(key) + "]";
  return resourceAddress;
}

function inspectState(value: unknown): StateInspection {
  if (!isRecord(value) || !Number.isInteger(value.version) || (value.version as number) < 1
    || !Number.isInteger(value.serial) || (value.serial as number) < 0 || !Array.isArray(value.resources)) {
    throw new Error("File does not match the Terraform state JSON structure.");
  }

  const resources: StateResourceSummary[] = value.resources.map((resource, index) => {
    if (!isRecord(resource) || typeof resource.type !== "string" || typeof resource.name !== "string") {
      throw new Error(`Terraform state resource at index ${index} is malformed.`);
    }
    const mode = typeof resource.mode === "string" ? resource.mode : "managed";
    const modulePrefix = typeof resource.module === "string" ? resource.module + "." : "";
    const provider = typeof resource.provider === "string" ? resource.provider : "unknown";
    const address = modulePrefix + (mode === "data" ? "data." : "") + resource.type + "." + resource.name;
    const instanceList = Array.isArray(resource.instances) ? resource.instances : [];
    return {
      address,
      mode,
      type: resource.type,
      provider,
      instances: instanceList.length,
      instanceAddresses: instanceList.map(instance => formatInstanceAddress(address, instance)),
    };
  });

  return {
    stateSchemaVersion: value.version as number,
    terraformVersion: typeof value.terraform_version === "string" ? value.terraform_version : null,
    lineage: typeof value.lineage === "string" ? value.lineage : null,
    serial: value.serial as number,
    resourceCount: resources.length,
    instanceCount: resources.reduce((total, resource) => total + resource.instances, 0),
    resources,
  };
}

async function readState(bytes: Uint8Array): Promise<StateInspection> {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error("State backup is not valid JSON.");
  }
  return inspectState(value);
}

export async function createStateManifest(filename: string, bytes: Uint8Array): Promise<StateManifest> {
  validateInput(filename, bytes);
  const inspection = await readState(bytes);
  return {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    filename,
    bytes: bytes.byteLength,
    sha256: await sha256(bytes),
    source: "user-supplied-backup",
    integrityVerified: false,
    inspection,
  };
}

export async function verifyStateBackup(filename: string, bytes: Uint8Array, expectedSha256: string): Promise<StateManifest> {
  const manifest = await createStateManifest(filename, bytes);
  if (!/^[a-f0-9]{64}$/i.test(expectedSha256) || manifest.sha256.toLowerCase() !== expectedSha256.toLowerCase()) {
    throw new Error("State backup checksum verification failed.");
  }
  return { ...manifest, integrityVerified: true };
}
