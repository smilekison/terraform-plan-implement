export type OnboardingStep = {
  id: string;
  title: string;
  summary: string;
  why: string;
  instructions: string[];
  expected: string;
  href: string;
  action: string;
  safety?: string;
};

export const onboardingSteps: OnboardingStep[] = [
  {
    id: "projects",
    title: "Create your first project",
    summary: "A project is the container for one infrastructure design and its related local simulation history.",
    why: "Projects keep separate infrastructure models organised. Always confirm the active project before editing or importing resources.",
    instructions: [
      "Open Projects from the sidebar.",
      "Create a project named VPC Lab (or another recognisable test name).",
      "Choose a default region if the project form offers one.",
      "Use the project selector in the top bar to make your new project active.",
      "Create a second temporary project only if you want to test project isolation."
    ],
    expected: "The top bar shows your project. Switching projects changes the project context; each project retains its own topology and simulation history.",
    href: "/projects",
    action: "Create a project"
  },
  {
    id: "topology",
    title: "Design an infrastructure topology",
    summary: "Topology is the visual model of resources and the relationships between them.",
    why: "The same project topology feeds the topology views, inventory, validation and local simulation. A connection on the canvas represents a model relationship, not a real cloud route.",
    instructions: [
      "Open Topology Studio, then choose Open interactive editor.",
      "Add a few resources from the palette, such as Internet, Subnet, Gateway, Firewall and Compute.",
      "Select each resource and give it a clear name, region, status and CIDR where relevant.",
      "Drag the nodes into a readable layout.",
      "Connect related resources using the canvas handles.",
      "Save or allow the editor to persist the changes, then navigate away and return."
    ],
    expected: "Your nodes and links remain visible after returning to the editor. The Overview resource count reflects the selected project's model.",
    href: "/topology/editor",
    action: "Open topology editor",
    safety: "This creates a local design only. It does not create a VPC, subnet, route table or security group in AWS."
  },
  {
    id: "simulate",
    title: "Validate and run a baseline simulation",
    summary: "Validation checks the structure of your model; simulation runs the local logical engine against it.",
    why: "This is the quickest way to find modelling issues before reviewing scenarios or generating Terraform plans.",
    instructions: [
      "Open Topology Studio and review the model validation summary.",
      "Correct any errors and read warnings rather than ignoring them.",
      "Open Simulations and choose New simulation.",
      "Keep Baseline validation selected for your first run.",
      "Check the project, environment and topology summary, then click Run simulation.",
      "Review passed checks, warnings, errors and the event timeline."
    ],
    expected: "A result appears with check counts and a timeline. The run is stored in the active project's simulation history and appears on Overview.",
    href: "/simulations/new",
    action: "Run baseline simulation",
    safety: "The logical simulator is local and deterministic. It does not send packets, call AWS APIs or change cloud resources."
  },
  {
    id: "scenarios",
    title: "Explore a failure scenario",
    summary: "Scenarios let you test how the logical model responds to a selected failure, degradation or latency condition.",
    why: "A baseline tells you how the model behaves normally. A scenario helps you inspect how the model behaves when a modeled component or condition changes.",
    instructions: [
      "Open Models & Scenarios.",
      "Review the available built-in scenarios and their descriptions.",
      "Choose or create a scenario whose target resource exists in your active project.",
      "Open New simulation and select that scenario.",
      "Run it and compare the result with your baseline run."
    ],
    expected: "The scenario is accepted only when its target is valid for the current topology. The result is recorded against the active project and environment.",
    href: "/scenarios",
    action: "Explore scenarios"
  },
  {
    id: "network",
    title: "Inspect network design and policies",
    summary: "Network tools help you reason about CIDR ranges, subnet sizing, connectivity assumptions and policy findings.",
    why: "These tools help review the design before you translate it into provider-specific Terraform configuration.",
    instructions: [
      "Open Subnet Planner and enter a parent CIDR such as 10.0.0.0/16.",
      "Create or inspect a smaller subnet such as 10.0.1.0/24.",
      "Open Network Explorer and review the available network analysis.",
      "Open Policy Lab and inspect the checks and findings for your model.",
      "Review Cost Model assumptions and Infrastructure Drift comparison options."
    ],
    expected: "The tools show calculations or findings from local model data and user-supplied assumptions. They do not perform live reachability tests or discover AWS resources.",
    href: "/network",
    action: "Open network tools",
    safety: "Cost figures are model estimates, not live provider quotes. Network findings are not proof of real packet reachability."
  },
  {
    id: "inventory",
    title: "Compare the topology views and inventory",
    summary: "Check that the different views represent the same active project's resources.",
    why: "This is an important integration check: it confirms that the project model is shared instead of each page showing unrelated sample data.",
    instructions: [
      "Open Infrastructure and check the resource inventory.",
      "Search for one resource name or Terraform address.",
      "Open the 3D Infrastructure view and confirm the same model is represented.",
      "Return to the topology editor and rename one resource.",
      "Reopen Infrastructure and 3D Infrastructure to check that the change is reflected.",
      "Switch to another project and confirm its resources remain separate."
    ],
    expected: "The inventory and visual views follow the active project model. The inventory is local model data, not live cloud discovery.",
    href: "/infrastructure",
    action: "Open infrastructure inventory"
  },
  {
    id: "terraform",
    title: "Connect the local Terraform agent",
    summary: "The agent runs allowlisted Terraform CLI operations on the computer where the agent process is started.",
    why: "This is a separate execution boundary from the browser and logical simulator. It lets you format, initialise, validate, plan and inspect Terraform locally.",
    instructions: [
      "On the computer that will run Terraform, install Node.js 22.12+ and Terraform CLI.",
      "From the InfraSim project directory, run npm install and npm run agent.",
      "Keep the agent terminal open and copy its bearer token.",
      "If InfraSim is hosted, configure the agent's exact allowed HTTPS origin using INFRASIM_AGENT_ORIGINS before starting it.",
      "Open Terraform execution, paste the token and connect the agent.",
      "Run Check Terraform installation and confirm the version is shown.",
      "Start with the built-in terraform_data example, then run fmt, init, validate, plan and show in order."
    ],
    expected: "The app connects to the local agent and the safe starter workflow produces a plan that can be inspected.",
    href: "/terraform",
    action: "Open Terraform execution",
    safety: "The agent is experimental and runs with the operating-system permissions of its process. Use trusted code and least-privilege credentials. Never expose port 4318 publicly. Do not apply a plan unless you deliberately intend to change real infrastructure."
  },
  {
    id: "reports",
    title: "Review activity and protect your workspace",
    summary: "Finish by reviewing local activity and learning how to export your workspace data.",
    why: "A repeatable workflow includes knowing where your local activity is recorded and how to preserve your work.",
    instructions: [
      "Open Activity & audit and review the events generated by your project work.",
      "Open Insights & Reports and inspect the available project summaries.",
      "Open Settings and review workspace export and restore options.",
      "Export a backup before experimenting with large changes.",
      "Keep Terraform state files, plan files, credentials and agent tokens out of source control and support messages."
    ],
    expected: "You know where to inspect local activity and how to preserve the workspace data supported by the current release.",
    href: "/settings",
    action: "Open workspace settings",
    safety: "Local audit events are not immutable server-side records. Terraform state can contain secrets; handle backups as sensitive files."
  }
];

export function getCompletedSteps(completedIds: string[]): OnboardingStep[] {
  const validIds = new Set(onboardingSteps.map((step) => step.id));
  return onboardingSteps.filter((step) => validIds.has(step.id) && completedIds.includes(step.id));
}
