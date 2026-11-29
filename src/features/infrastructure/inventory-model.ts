import type { InfrastructureResource, Topology } from "@core/domain";

export interface InfrastructureInventorySummary {
  resources: number;
  connections: number;
  securityBoundaries: number;
  dataServices: number;
  healthy: number;
  warning: number;
  failed: number;
  unknown: number;
}

export function summarizeInfrastructure(topology: Topology): InfrastructureInventorySummary {
  return topology.resources.reduce<InfrastructureInventorySummary>((summary, resource) => {
    summary.resources += 1;
    if (resource.kind === "firewall") summary.securityBoundaries += 1;
    if (resource.kind === "database" || resource.kind === "cache") summary.dataServices += 1;
    summary[resource.status] += 1;
    return summary;
  }, {
    resources: 0,
    connections: topology.links.length,
    securityBoundaries: 0,
    dataServices: 0,
    healthy: 0,
    warning: 0,
    failed: 0,
    unknown: 0,
  });
}

export function filterInfrastructureResources(
  resources: InfrastructureResource[],
  query: string,
  status: string,
): InfrastructureResource[] {
  const normalized = query.trim().toLocaleLowerCase();
  return resources.filter(resource => {
    const matchesQuery = !normalized || [
      resource.name,
      resource.id,
      resource.kind,
      resource.region,
      resource.zone ?? "",
      resource.cidr ?? "",
      resource.metadata?.terraformAddress ?? "",
    ].some(value => value.toLocaleLowerCase().includes(normalized));
    return matchesQuery && (status === "all" || resource.status === status);
  });
}
