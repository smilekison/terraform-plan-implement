import { describe, expect, it } from "vitest";
import { EXECUTION_ACTIONS, STARTER_CONFIGURATION } from "./execution-config";

describe("Terraform first-run configuration", () => {
  it("uses the built-in terraform_data resource for a local-only apply journey", () => {
    expect(STARTER_CONFIGURATION).toContain('resource "terraform_data" "first_run"');
    expect(STARTER_CONFIGURATION).toContain('output "infrasim_first_run"');
    expect(STARTER_CONFIGURATION).toContain("Terraform apply completed");
    expect(STARTER_CONFIGURATION).not.toMatch(/required_providers\s*\{/);
    expect(STARTER_CONFIGURATION).not.toMatch(/provider\s+"(aws|azurerm|google)"/);
  });

  it("keeps the complete reviewed execution and separate destroy workflow visible", () => {
    expect(EXECUTION_ACTIONS.map(action => action.id)).toEqual([
      "fmt", "init", "validate", "plan", "show", "apply",
      "destroy-plan", "show-destroy", "apply-destroy",
    ]);
  });
});
