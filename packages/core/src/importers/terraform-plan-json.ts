import type { InfrastructureLink, InfrastructureResource, ResourceKind } from "../domain";

export interface TerraformPlanImportResult {
  resources: InfrastructureResource[];
  links: InfrastructureLink[];
  warnings: string[];
  source: "terraform-plan-json";
}

const resourceKinds: Record<string, ResourceKind> = {
  aws_vpc: "vpc",
  aws_subnet: "subnet",
  aws_instance: "compute",
  aws_db_instance: "database",
  aws_lb: "load-balancer",
  aws_internet_gateway: "gateway",
  aws_nat_gateway: "gateway",
  aws_security_group: "firewall",
  aws_elasticache_cluster: "cache",
};

type PlanChange = {
  address?: string;
  type?: string;
  change?: { actions?: string[]; after?: Record<string, unknown> | null };
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function collectModuleResources(moduleValue: unknown): Record<string, unknown>[] {
  const moduleConfig = record(moduleValue);
  const resources = Array.isArray(moduleConfig.resources)
    ? moduleConfig.resources.map(record)
    : [];
  const children = Array.isArray(moduleConfig.child_modules)
    ? moduleConfig.child_modules
    : [];
  return [...resources, ...children.flatMap(collectModuleResources)];
}

function collectReferences(value: unknown, references: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectReferences(item, references);
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (key === "references" && Array.isArray(child)) {
      for (const reference of child) {
        if (typeof reference === "string") references.add(reference);
      }
    } else {
      collectReferences(child, references);
    }
  }
}

/**
 * Imports static Terraform plan JSON only.
 * Never executes Terraform, providers, modules, provisioners, or cloud API calls.
 */
export function importTerraformPlanJson(input: string): TerraformPlanImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch {
    throw new Error("The uploaded file is not valid JSON.");
  }

  const root = record(parsed);
  if (!Array.isArray(root.resource_changes)) {
    throw new Error("This JSON is not a Terraform plan: resource_changes is missing.");
  }

  const warnings: string[] = [];
  const resources: InfrastructureResource[] = [];
  const usedResourceIds = new Set<string>();
  const changes = root.resource_changes as PlanChange[];

  for (const [index, rawItem] of changes.entries()) {
    const item = record(rawItem) as PlanChange;
    const type = typeof item.type === "string" ? item.type : "";
    const address = typeof item.address === "string" ? item.address : "";
    if (!address) {
      warnings.push(`Resource change ${index + 1} skipped: Terraform address is missing.`);
      continue;
    }

    const actions = Array.isArray(item.change?.actions)
      ? item.change.actions.filter((action): action is string => typeof action === "string")
      : [];
    if (actions.length === 0) {
      warnings.push(`Resource change skipped because actions are missing: ${address}`);
      continue;
    }
    if (actions.includes("delete") && !actions.some((action) => action === "create" || action === "update" || action === "read")) {
      continue;
    }

    const kind = resourceKinds[type];
    if (!kind) {
      warnings.push("Unsupported resource type skipped: " + (type || "unknown"));
      continue;
    }

    if (!item.change?.after || typeof item.change.after !== "object" || Array.isArray(item.change.after)) {
      warnings.push(`Resource skipped because its planned attributes are unavailable: ${address}`);
      continue;
    }

    const after = record(item.change.after);
    const tags = record(after.tags);
    const name = typeof tags.Name === "string" ? tags.Name : address.split(".").slice(-1)[0];
    const region = typeof after.region === "string" ? after.region : "unknown";
    const cidr = typeof after.cidr_block === "string" ? after.cidr_block : undefined;
    const baseId = address.replace(/[^a-zA-Z0-9_-]/g, "-") || `resource-${index + 1}`;
    let id = baseId;
    let suffix = 2;
    while (usedResourceIds.has(id)) {
      id = baseId + "-" + suffix;
      suffix += 1;
    }
    usedResourceIds.add(id);

    resources.push({
      id,
      name,
      kind,
      region,
      status: "unknown",
      x: 100 + (resources.length % 4) * 210,
      y: 100 + Math.floor(resources.length / 4) * 150,
      ...(cidr ? { cidr } : {}),
      metadata: {
        terraformAddress: address,
        terraformType: type,
        plannedActions: actions.join(","),
      },
    });
  }

  const configuration = record(root.configuration);
  const rootModule = record(configuration.root_module);
  const configuredResources = collectModuleResources(rootModule);
  const addressToId = new Map(
    resources.map((resource) => [resource.metadata?.terraformAddress ?? "", resource.id] as const),
  );
  const addresses = [...addressToId.keys()].filter(Boolean).sort((left, right) => right.length - left.length);
  const links: InfrastructureLink[] = [];
  const linkKeys = new Set<string>();

  for (const configured of configuredResources) {
    const address = typeof configured.address === "string" ? configured.address : "";
    const dependentId = addressToId.get(address);
    if (!dependentId) continue;

    const references = new Set<string>();
    collectReferences(configured.expressions, references);
    for (const reference of references) {
      const dependencyAddress = addresses.find(
        (candidate) =>
          reference === candidate ||
          reference.startsWith(candidate + ".") ||
          reference.startsWith(candidate + "["),
      );
      if (!dependencyAddress) continue;
      const dependencyId = addressToId.get(dependencyAddress);
      if (!dependencyId || dependencyId === dependentId) continue;

      const key = dependencyId + "->" + dependentId;
      if (linkKeys.has(key)) continue;
      linkKeys.add(key);
      links.push({
        id: "terraform-dependency-" + links.length,
        source: dependencyId,
        target: dependentId,
        protocol: "DEPENDS_ON",
      });
    }
  }

  if (resources.length === 0) {
    warnings.push("No supported, non-deleted AWS resources were found in this plan.");
  }
  if (resources.length > 0 && links.length === 0) {
    warnings.push("No dependency connections could be reconstructed from the plan configuration references.");
  }

  return { resources, links, warnings, source: "terraform-plan-json" };
}
