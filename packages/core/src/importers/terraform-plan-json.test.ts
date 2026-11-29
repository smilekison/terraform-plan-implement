import { describe, it, expect } from "vitest";
import { importTerraformPlanJson } from "./terraform-plan-json";

describe("Terraform plan JSON importer", () => {
  it("maps supported AWS resources without executing Terraform", () => {
    const result = importTerraformPlanJson(JSON.stringify({ resource_changes: [
      { address: "aws_vpc.main", type: "aws_vpc", change: { actions: ["create"], after: { cidr_block: "10.0.0.0/16", region: "eu-west-1", tags: { Name: "Main VPC" } } } },
      { address: "aws_instance.api", type: "aws_instance", change: { actions: ["create"], after: { region: "eu-west-1" } } },
    ] }));
    expect(result.resources).toHaveLength(2);
    expect(result.resources[0].kind).toBe("vpc");
    expect(result.resources[0].cidr).toBe("10.0.0.0/16");
    expect(result.resources[1].kind).toBe("compute");
  });

  it("skips deleted and unsupported resources with a warning", () => {
    const result = importTerraformPlanJson(JSON.stringify({ resource_changes: [
      { address: "aws_vpc.old", type: "aws_vpc", change: { actions: ["delete"], after: null } },
      { address: "random_id.example", type: "random_id", change: { actions: ["create"], after: {} } },
    ] }));
    expect(result.resources).toHaveLength(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("rejects malformed JSON and non-plan JSON", () => {
    expect(() => importTerraformPlanJson("{")).toThrow("valid JSON");
    expect(() => importTerraformPlanJson("{}")).toThrow("resource_changes");
  });

  it("reconstructs dependency edges from Terraform configuration references", () => {
    const result = importTerraformPlanJson(JSON.stringify({
      resource_changes: [
        { address: "aws_vpc.main", type: "aws_vpc", change: { actions: ["create"], after: { cidr_block: "10.0.0.0/16", region: "eu-west-1" } } },
        { address: "aws_subnet.public", type: "aws_subnet", change: { actions: ["create"], after: { cidr_block: "10.0.1.0/24", region: "eu-west-1" } } },
      ],
      configuration: { root_module: { resources: [
        { address: "aws_vpc.main", expressions: { cidr_block: { constant_value: "10.0.0.0/16" } } },
        { address: "aws_subnet.public", expressions: { vpc_id: { references: ["aws_vpc.main.id"] } } },
      ] } },
    }));
    expect(result.links).toHaveLength(1);
    expect(result.links[0].source).toBe(result.resources[0].id);
    expect(result.links[0].target).toBe(result.resources[1].id);
    expect(result.links[0].protocol).toBe("DEPENDS_ON");
  });

  it("walks nested Terraform modules when reconstructing dependencies", () => {
    const result = importTerraformPlanJson(JSON.stringify({
      resource_changes: [
        { address: "aws_vpc.main", type: "aws_vpc", change: { actions: ["create"], after: {} } },
        { address: "module.app.aws_instance.api", type: "aws_instance", change: { actions: ["create"], after: {} } },
      ],
      configuration: { root_module: {
        resources: [{ address: "aws_vpc.main", expressions: {} }],
        child_modules: [{ resources: [{ address: "module.app.aws_instance.api", expressions: { vpc_id: { references: ["aws_vpc.main.id"] } } }] }],
      } },
    }));
    expect(result.links).toHaveLength(1);
  });

  it("skips resource changes with a missing address, action or planned attributes", () => {
    const result = importTerraformPlanJson(JSON.stringify({ resource_changes: [
      { type: "aws_vpc", change: { actions: ["create"], after: {} } },
      { address: "aws_vpc.no-actions", type: "aws_vpc", change: { actions: [], after: {} } },
      { address: "aws_vpc.unknown-after", type: "aws_vpc", change: { actions: ["create"], after: null } },
    ] }));
    expect(result.resources).toHaveLength(0);
    expect(result.warnings).toHaveLength(4);
    expect(result.warnings).toContain("No supported, non-deleted AWS resources were found in this plan.");
  });

  it("uses deterministic unique resource identifiers for repeated addresses", () => {
    const result = importTerraformPlanJson(JSON.stringify({ resource_changes: [
      { address: "aws_instance.api", type: "aws_instance", change: { actions: ["create"], after: {} } },
      { address: "aws_instance.api", type: "aws_instance", change: { actions: ["create"], after: {} } },
    ] }));
    expect(result.resources.map((resource) => resource.id)).toEqual(["aws_instance-api", "aws_instance-api-2"]);
  });
});
