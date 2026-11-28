import type { InfrastructureResource, ResourceKind } from "../domain";

export interface TerraformPlanImportResult {
  resources: InfrastructureResource[];
  warnings: string[];
  source: "terraform-plan-json";
}

const resourceKinds: Record<string,ResourceKind> = {
  aws_vpc:"vpc", aws_subnet:"subnet", aws_instance:"compute",
  aws_db_instance:"database", aws_lb:"load-balancer",
  aws_internet_gateway:"gateway", aws_nat_gateway:"gateway",
  aws_security_group:"firewall", aws_elasticache_cluster:"cache"
};

type PlanChange = {
  address?: string;
  type?: string;
  change?: { actions?: string[]; after?: Record<string,unknown> | null };
};

function record(value:unknown):Record<string,unknown> {
  return value && typeof value==="object" && !Array.isArray(value) ? value as Record<string,unknown> : {};
}

/** Imports static Terraform plan JSON only. Never executes Terraform, providers, modules, or provisioners. */
export function importTerraformPlanJson(input:string):TerraformPlanImportResult {
  let parsed:unknown;
  try { parsed=JSON.parse(input); } catch { throw new Error("The uploaded file is not valid JSON."); }
  const root=record(parsed);
  if (!Array.isArray(root.resource_changes)) throw new Error("This JSON is not a Terraform plan: resource_changes is missing.");
  const warnings:string[]=[];
  const resources:InfrastructureResource[]=[];
  const changes=root.resource_changes as PlanChange[];
  for (const item of changes) {
    const type=item.type ?? "";
    const kind=resourceKinds[type];
    const actions=item.change?.actions ?? [];
    if (actions.includes("delete") && !actions.includes("create") && !actions.includes("update")) continue;
    if (!kind) { warnings.push("Unsupported resource type skipped: "+(type||"unknown")); continue; }
    const after=record(item.change?.after);
    const tags=record(after.tags);
    const address=item.address ?? type+"-"+resources.length;
    const name=typeof tags.Name==="string" ? tags.Name : address.split(".").slice(-1)[0];
    const region=typeof after.region==="string" ? after.region : "unknown";
    const cidr=typeof after.cidr_block==="string" ? after.cidr_block : undefined;
    resources.push({
      id:address.replace(/[^a-zA-Z0-9_-]/g,"-"),
      name,kind,region,status:"unknown",
      x:100+(resources.length%4)*210,y:100+Math.floor(resources.length/4)*150,
      ...(cidr?{cidr}:{}),
      metadata:{terraformAddress:address,terraformType:type,plannedActions:actions.join(",")}
    });
  }
  if (resources.length===0) warnings.push("No supported, non-deleted AWS resources were found in this plan.");
  return {resources,warnings,source:"terraform-plan-json"};
}
