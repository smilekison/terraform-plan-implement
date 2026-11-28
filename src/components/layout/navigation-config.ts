import { Activity, Boxes, Calculator, ChartNoAxesCombined, Cloud, GitBranch, GitCompareArrows, LayoutDashboard, Network, RadioTower, Settings, ShieldCheck, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavigationItem = { href: string; label: string; icon: LucideIcon };
export type NavigationGroup = { label: string; items: NavigationItem[] };

/** Single source of truth for the workspace's primary navigation. */
export const navigationGroups: NavigationGroup[] = [
  { label: "Workspace", items: [
    { href: "/", label: "Overview", icon: LayoutDashboard },
    { href: "/projects", label: "Projects", icon: Boxes },
    { href: "/simulations", label: "Simulations", icon: Activity },
    { href: "/infrastructure", label: "Infrastructure", icon: Network },
  ]},
  { label: "Engineering", items: [
    { href: "/topology", label: "Topology Studio", icon: Workflow },
    { href: "/topology/3d", label: "3D Infrastructure", icon: Boxes },
    { href: "/network", label: "Network Explorer", icon: Network },
    { href: "/network/policies", label: "Policy Lab", icon: ShieldCheck },
    { href: "/network/subnets", label: "Subnet Planner", icon: Network },
    { href: "/network/drift", label: "Infrastructure Drift", icon: GitCompareArrows },
    { href: "/network/costs", label: "Cost Model", icon: Calculator },
    { href: "/scenarios", label: "Models & Scenarios", icon: GitBranch },
    { href: "/environments", label: "Environments", icon: Cloud },
    { href: "/insights", label: "Insights & Reports", icon: ChartNoAxesCombined },
  ]},
  { label: "Platform", items: [
    { href: "/integrations", label: "Integrations", icon: RadioTower },
    { href: "/security", label: "Security", icon: ShieldCheck },
    { href: "/settings", label: "Settings", icon: Settings },
  ]},
];
