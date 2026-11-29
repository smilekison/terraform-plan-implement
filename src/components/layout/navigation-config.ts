import { Activity, Boxes, Calculator, ChartNoAxesCombined, Cloud, GitBranch, GitCompareArrows, LayoutDashboard, Network, RadioTower, Settings, ShieldCheck, Workflow, Rocket, FileCode2, TerminalSquare, History, FileKey2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavigationItem = { href: string; label: string; icon: LucideIcon };
export type NavigationGroup = { label: string; items: NavigationItem[] };

/** Single source of truth for primary navigation destinations. */
export const navigationGroups: NavigationGroup[] = [
 { label: "Workspace", items: [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/onboarding", label: "Getting started", icon: Rocket },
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
  { href: "/terraform", label: "Terraform execution", icon: TerminalSquare },\n    { href: "/terraform/state", label: "Terraform state", icon: FileKey2 },
  { href: "/imports/terraform", label: "Terraform plan review", icon: FileCode2 },
 ]},
 { label: "Governance", items: [\n    { href: "/governance/policies", label: "Plan policy lab", icon: ShieldCheck },\n    { href: "/activity", label: "Activity & audit", icon: History },\n  ]},\n  { label: "Platform", items: [
  { href: "/integrations", label: "Integrations", icon: RadioTower },
  { href: "/security", label: "Security", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings },
 ]}
];
