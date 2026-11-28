export type OnboardingStep = {
  id: string;
  title: string;
  description: string;
  href: string;
  action: string;
};

export const onboardingSteps: OnboardingStep[] = [
  { id: "topology", title: "Inspect your infrastructure model", description: "Open the sample topology, inspect resources and connections, and understand the model that powers the workbench.", href: "/topology", action: "Explore topology" },
  { id: "simulate", title: "Run your first simulation", description: "Execute deterministic local validation and inspect findings, event traces and synthetic metrics.", href: "/simulations/new", action: "Run simulation" },
  { id: "network", title: "Check network behaviour", description: "Explore reachability, route decisions, network ACL evaluation and subnet planning.", href: "/network", action: "Open network tools" },
  { id: "terraform", title: "Import a Terraform plan", description: "Upload a Terraform plan JSON file, review supported resources and findings, then decide what to add to the local topology.", href: "/imports/terraform", action: "Import Terraform" },
];

export function getCompletedSteps(completedIds: string[]): OnboardingStep[] {
  const validIds = new Set(onboardingSteps.map((step) => step.id));
  return onboardingSteps.filter((step) => validIds.has(step.id) && completedIds.includes(step.id));
}
