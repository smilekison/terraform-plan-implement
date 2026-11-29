import { describe, expect, it } from "vitest";
import { demoTopology } from "@core/fixtures/demo-topology";
import { filterInfrastructureResources, summarizeInfrastructure } from "./inventory-model";

describe("infrastructure inventory model", () => {
  it("summarises resource and connection counts from the supplied topology", () => {
    expect(summarizeInfrastructure(demoTopology)).toMatchObject({
      resources: demoTopology.resources.length,
      connections: demoTopology.links.length,
      securityBoundaries: demoTopology.resources.filter(item => item.kind === "firewall").length,
      dataServices: demoTopology.resources.filter(item => item.kind === "database" || item.kind === "cache").length,
    });
  });

  it("filters resources by searchable identity and status", () => {
    const resources = demoTopology.resources;
    expect(filterInfrastructureResources(resources, "database", "all").length).toBeGreaterThan(0);
    expect(filterInfrastructureResources(resources, "", "failed").every(item => item.status === "failed")).toBe(true);
    expect(filterInfrastructureResources(resources, "not-a-resource", "all")).toEqual([]);
  });
});
