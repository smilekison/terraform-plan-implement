export const STARTER_CONFIGURATION = `terraform {
  required_version = ">= 1.5.0"
}

# Start with a provider-neutral configuration.
# Add a required_providers block and provider configuration only after
# choosing the cloud account and region you intend to use.
# No resources are created by this starter configuration.
`;

export const EXECUTION_ACTIONS = [
  { id: "fmt", label: "terraform fmt -check", detail: "Check HCL formatting" },
  { id: "init", label: "terraform init", detail: "Download and lock provider dependencies" },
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
