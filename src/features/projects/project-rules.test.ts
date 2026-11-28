import { describe, expect, it } from "vitest";
import { filterProjects, createProjectId } from "./project-rules";
import { initialProjects } from "./project-data";
describe("project portfolio rules", () => {
  it("filters names case-insensitively", () => expect(filterProjects(initialProjects, { query: "CUSTOMER", environment: "All" }).map((p) => p.id)).toEqual(["project-customer-portal"]));
  it("filters by region and environment", () => expect(filterProjects(initialProjects, { query: "eu-west", environment: "Development" }).map((p) => p.id)).toEqual(["project-data-services"]));
  it("handles empty filters", () => expect(filterProjects(initialProjects, { query: "  ", environment: "All" })).toHaveLength(3));
  it("creates namespaced ids", () => expect(createProjectId("1234")).toBe("project-1234"));
});
