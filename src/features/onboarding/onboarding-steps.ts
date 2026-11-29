export type OnboardingStep = { id: string; title: string; description: string; href: string; action: string };

export const onboardingSteps: OnboardingStep[] = [
 { id: "projects", title: "Create and select a project", description: "Create a project and switch between projects from the global workspace header. Each project owns its own local topology model.", href: "/projects", action: "Open projects" },
 { id: "topology", title: "Design your infrastructure topology", description: "Add resources, connect dependencies and validate the model. The 2D editor and 3D view use the selected project's saved topology.", href: "/topology/editor", action: "Open topology editor" },
 { id: "simulate", title: "Run your first simulation", description: "Run deterministic local validation against the active project's topology, then inspect findings and the event trace.", href: "/simulations/new", action: "Run simulation" },
 { id: "scenarios", title: "Create a failure scenario", description: "Create project-specific resource-failure, degradation or latency scenarios and verify their targets.", href: "/scenarios", action: "Open scenarios" },
 { id: "network", title: "Check network behaviour", description: "Explore reachability, route decisions, network policy evaluation and subnet planning.", href: "/network", action: "Open network tools" },
 { id: "costs", title: "Estimate infrastructure costs", description: "Enter your own unit rates and quantities to build a per-project estimate. These are assumptions, not live cloud quotes.", href: "/network/costs", action: "Open cost model" },
 { id: "drift", title: "Compare an approved topology baseline", description: "Save or import an approved topology snapshot, then compare the active project model and export a drift report.", href: "/network/drift", action: "Open drift analysis" },
 { id: "terraform", title: "Execute Terraform locally (experimental)", description: "Connect the local agent to run init, validate and plan, inspect the saved plan JSON, then explicitly approve apply. Use only trusted configuration and short-lived least-privilege credentials.", href: "/terraform", action: "Open Terraform execution" },
 { id: "reports", title: "Review and back up your workspace", description: "Open project-scoped Insights, export reports, then use Settings to export or restore all project topologies and workspace preferences.", href: "/settings", action: "Open workspace settings" },
];

export function getCompletedSteps(completedIds: string[]): OnboardingStep[] {
 const validIds = new Set(onboardingSteps.map(step => step.id));
 return onboardingSteps.filter(step => validIds.has(step.id) && completedIds.includes(step.id));
}
