import { describe, expect, it } from "vitest";
import { createStateManifest, verifyStateBackup } from "./state-backup";

const state = {
  version: 4,
  terraform_version: "1.9.8",
  serial: 3,
  lineage: "01234567-89ab-cdef-0123-456789abcdef",
  resources: [
    {
      mode: "managed",
      type: "aws_instance",
      name: "web",
      provider: 'provider["registry.terraform.io/hashicorp/aws"]',
      instances: [
        { index_key: 0, attributes: { id: "i-example" } },
        { index_key: "blue", attributes: { id: "i-example-2" } },
      ],
    },
    {
      mode: "data",
      type: "aws_ami",
      name: "base",
      provider: 'provider["registry.terraform.io/hashicorp/aws"]',
      instances: [{ attributes: { id: "ami-example" } }],
    },
  ],
};
const bytes = new TextEncoder().encode(JSON.stringify(state));

describe("Terraform state backup validation", () => {
  it("creates an inspection summary with true state schema version and indexed addresses", async () => {
    const manifest = await createStateManifest("terraform.tfstate.backup", bytes);
    expect(manifest.sha256).toHaveLength(64);
    expect(manifest.integrityVerified).toBe(false);
    expect(manifest.inspection).toMatchObject({
      stateSchemaVersion: 4,
      terraformVersion: "1.9.8",
      lineage: state.lineage,
      serial: 3,
      resourceCount: 2,
      instanceCount: 3,
    });
    expect(manifest.inspection?.resources.map(resource => resource.address)).toEqual([
      "aws_instance.web",
      "data.aws_ami.base",
    ]);
    expect(manifest.inspection?.resources[0].instanceAddresses).toEqual([
      "aws_instance.web[0]",
      'aws_instance.web["blue"]',
    ]);
    expect(manifest.inspection?.resources[1].instanceAddresses).toEqual(["data.aws_ami.base"]);
    const verified = await verifyStateBackup(manifest.filename, bytes, manifest.sha256);
    expect(verified.bytes).toBe(bytes.length);
    expect(verified.integrityVerified).toBe(true);
  });

  it("rejects a bad checksum and malformed state structure", async () => {
    await expect(verifyStateBackup("terraform.tfstate", bytes, "invalid")).rejects.toThrow("checksum");
    await expect(createStateManifest("terraform.tfstate", new TextEncoder().encode("{}"))).rejects.toThrow("Terraform state");
    await expect(createStateManifest("terraform.tfstate", new TextEncoder().encode(JSON.stringify({
      version: 4, serial: 0, resources: [{ type: 5, name: "bad" }],
    })))).rejects.toThrow("malformed");
  });

  it("rejects invalid JSON, wrong filenames and empty/oversized backups", async () => {
    await expect(createStateManifest("terraform.tfstate", new TextEncoder().encode("{"))).rejects.toThrow("valid JSON");
    await expect(createStateManifest("credentials.json", bytes)).rejects.toThrow("filenames");
    await expect(createStateManifest("terraform.tfstate", new Uint8Array())).rejects.toThrow("between 1 byte");
  });

  it("rejects malformed instance lists, unsafe indexes and duplicate addresses", async () => {
    const malformedInstances = { ...state, resources: [{ mode: "managed", type: "aws_instance", name: "web", instances: null }] };
    await expect(createStateManifest("terraform.tfstate", new TextEncoder().encode(JSON.stringify(malformedInstances)))).rejects.toThrow("instances list");
    const invalidIndex = { ...state, resources: [{ mode: "managed", type: "aws_instance", name: "web", instances: [{ index_key: -1 }] }] };
    await expect(createStateManifest("terraform.tfstate", new TextEncoder().encode(JSON.stringify(invalidIndex)))).rejects.toThrow("invalid instance index");
    const duplicate = { ...state, resources: [
      { mode: "managed", type: "aws_instance", name: "web", instances: [] },
      { mode: "managed", type: "aws_instance", name: "web", instances: [] },
    ] };
    await expect(createStateManifest("terraform.tfstate", new TextEncoder().encode(JSON.stringify(duplicate)))).rejects.toThrow("duplicate resource address");
  });

});
