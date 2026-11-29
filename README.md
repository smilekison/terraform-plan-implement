# InfraSim

InfraSim is a local-first infrastructure design, Terraform analysis and failure-simulation workspace. Its differentiator is explainable infrastructure engineering: design a topology, inspect connectivity, test failure scenarios, compare changes and review infrastructure plans before deployment.

## Product capabilities

- Modular Next.js App Router application, with thin route composition under `src/app` and feature implementations under `src/features`.
- Responsive application shell, global project/environment selectors, shared UI primitives and keyboard-accessible navigation.
- Independent local topology model per project, with a one-time migration of the previous single-topology storage key.
- Interactive 2D React Flow editor and 3D topology renderer reading the same project model. The editor supports resource and connection create/read/update/delete, duplicate, architecture metadata, starter templates, import/export and project-scoped persistence.
- Infrastructure lifecycle workspace at `/lifecycle`, joining design, validation, Terraform generation, plan/apply, state, drift, cost, updates and destroy workflows.
- Terraform plan JSON importer for static analysis and resource mapping.
- AWS Terraform generator at `/terraform/generate`: emits editable `main.tf`, `variables.tf`, `outputs.tf` and assumptions README from validated topology. It maps VPC, subnet, internet/NAT gateway, security group, EC2, ALB, RDS and ElastiCache resources, and makes missing network inputs explicit.
- **Experimental local Terraform execution workflow** at `/terraform`: imports generated topology bundles into the local agent workspace, then supports fmt/init/validate/plan/show/apply and reviewed destroy plans. The default `terraform_data` sandbox still provisions no cloud resources.
- Read-only Terraform state inspector at `/terraform/state`: parses local state backups, summarises resource inventory and optionally verifies an independently trusted SHA-256 digest.
- Project-specific scenario libraries, deterministic logical simulation, network analysis, cost assumptions, drift baselines and evidence reports.
- Workspace JSON export/restore containing project-keyed models, scenarios, environments, preferences and simulation history.
- Versioned API routes for health, OpenAPI, topology validation, simulation, scenarios, reachability, policy evaluation and subnet planning.

## Feature-oriented structure

```text
agent/                         # Separate localhost Terraform process, command allowlist and tests
src/
  app/                         # Thin route composition, including /terraform
  components/
    layout/                    # AppShell, Sidebar, workspace header and navigation
    ui/                        # Shared design-system primitives
  features/
    dashboard/
    environments/
    imports/                   # Static Terraform plan review
    insights/
    integrations/
    network/                   # Reachability, policies, subnets, costs and drift
    projects/
    scenarios/
    security/
    settings/
    simulations/
    lifecycle/                 # End-to-end infrastructure lifecycle workspace
    terraform-execution/       # Agent API client, execution UI and focused tests
    terraform-generation/      # Topology fingerprint, generated bundle storage and AWS HCL UI
    terraform-state/           # Read-only state JSON inspection and integrity UI
    topology/
      model/                   # Project-keyed topology repository + hook
  lib/
    storage/                    # Validated browser persistence
    workspace/                  # Workspace contracts, selection store and backup validation
packages/
  core/src/
    cost/ fixtures/ importers/ network/ scenarios/ schemas/ simulation/ topology/
```



## Run locally

Requires Node.js 22.12+ and npm 10+.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Run real Terraform commands (experimental local agent)

In a second terminal, from the repository root:

```bash
npm run agent
```

The agent binds only to `127.0.0.1:4318`, prints a bearer token and creates workspaces under `~/.infrasim/workspaces`. Paste the token into **Terraform execution**. With the local app the default CORS allowlist permits `http://localhost:3000` and `http://127.0.0.1:3000`.

For a hosted app, configure the local agent with its exact origin:
```bash
INFRASIM_AGENT_ORIGINS="https://your-infrasim-domain.example" npm run agent
```

Workflow: **Connect → check Terraform version → edit/save main.tf → fmt → init → validate → plan → inspect show -json → acknowledge plan → confirm apply**. The default `terraform_data` example changes local state only and provisions no cloud infrastructure; select a provider deliberately for real cloud changes. The agent binds approval to the exact binary plan SHA-256 and does not accept arbitrary commands or filesystem paths. It records local workspace and job lifecycle events in a permission-restricted JSONL audit file; this log is not tamper-proof. Read [agent/README.md](agent/README.md) before using cloud credentials.

## Quality commands

```bash
npm run lint -- --max-warnings=0
npm run typecheck
npm run test
npm run test:agent
npm run build
```

## Docker

```bash
docker build -t infrasim:local .
docker run --rm -p 3000:3000 infrasim:local
```

Docker runs the web app; the local Terraform agent is a separate process and must run on the browser user's computer.

## Trust boundaries and roadmap

InfraSim's local topology, scenario, cost and simulation features do not require cloud credentials. Terraform plan import parses JSON as data and does not execute providers. The new execution preview is deliberately separate: the browser sends reviewed `.tf` files to a localhost-only agent, and that agent invokes only a fixed Terraform command allowlist with no shell.

The preview is not a production cloud control plane. It has no multi-user authorization, remote worker isolation, signed approvals, immutable server-authoritative audit events, remote state backend orchestration or managed credential broker. The local agent retains a bounded JSONL operational log, and the browser stores a separate best-effort activity list; neither is tamper-proof. The state inspector reads state files supplied to the workspace; drift and cost screens use local baselines and editable assumptions rather than claiming live provider inventory or metered cloud billing. Provider/module code executes locally and may access credentials available to the agent process. Use only trusted source, least-privilege short-lived credentials, and non-production infrastructure until those production controls exist. The app does not claim that a plan is safe merely because `terraform validate` succeeds.
