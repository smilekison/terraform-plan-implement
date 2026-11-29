export const STARTER_CONFIGURATION = `terraform {
  required_version = ">= 1.5.0"
}

# InfraSim's first-run example uses Terraform's built-in terraform_data resource.
# It changes local Terraform state only; it does not create cloud infrastructure.
# After testing init, validate, plan, inspect and apply, replace it with a reviewed
# provider configuration and resources for your chosen cloud account.

resource "terraform_data" "first_run" {
  input = {
    workspace   = "infrasim"
    environment = "local-sandbox"
    purpose     = "Verify the Terraform workflow without provisioning cloud resources"
  }
}

output "infrasim_first_run" {
  description = "Local-only value proving Terraform apply completed."
  value       = terraform_data.first_run.output
}
`;

export const EXECUTION_ACTIONS = [
  { id: "fmt", label: "terraform fmt -check", detail: "Check HCL formatting" },
  { id: "init", label: "terraform init", detail: "Prepare the local Terraform workspace" },
  { id: "validate", label: "terraform validate", detail: "Check syntax and provider schema" },
  { id: "plan", label: "terraform plan", detail: "Calculate proposed infrastructure changes" },
  { id: "show", label: "terraform show -json", detail: "Inspect the exact saved plan artifact" },
  { id: "apply", label: "terraform apply", detail: "Apply only the reviewed saved plan" },
  { id: "destroy-plan", label: "terraform plan -destroy", detail: "Generate a separately reviewed destruction plan" },
  { id: "show-destroy", label: "terraform show -json (destroy)", detail: "Inspect the exact destroy plan" },
  { id: "apply-destroy", label: "terraform apply (destroy plan)", detail: "Apply only the explicitly approved destroy plan" },
] as const;

export const DEFAULT_WORKSPACE_ID = "infrasim-default";
export const WORKSPACE_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

export type TerraformActionId = typeof EXECUTION_ACTIONS[number]["id"];
export type TerraformPlanMode = "normal" | "destroy";
