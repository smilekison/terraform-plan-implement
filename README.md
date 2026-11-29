# InfraSim

InfraSim is a local-first infrastructure design, Terraform analysis and failure-simulation workspace. Its differentiator is explainable infrastructure engineering: design a topology, inspect connectivity, test failure scenarios, compare changes and review infrastructure plans before deployment.

## Product capabilities

- Modular Next.js App Router application, with thin route composition under `src/app` and feature implementations under `src/features`.
- Responsive application shell, global project/environment selectors, shared UI primitives and keyboard-accessible navigation.
- Independent local topology model per project, with a one-time migration of the previous single-topology storage key.
- Interactive 2D React Flow editor and 3D topology renderer reading the same project model.
- Terraform plan JSON importer for static analysis and resource mapping.
- **Experimental local Terraform execution workflow** at `/terraform`: edit a root `.tf` file, connect to a localhost agent, run init/validate/plan, inspect the exact saved plan, and explicitly approve/apply that plan.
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
    terraform-execution/       # Agent API client, execution UI and focused tests
    topology/
      model/                   # Project-keyed topology repository + hook
  lib/
    storage/                    # Validated browser persistence
    workspace/                  # Workspace contracts, selection store and backup validation
packages/
  core/src/
    cost/ fixtures/ importers/ network/ scenarios/ schemas/ simulation/ topology/
```


## First execution: recommended workflow

InfraSim's Terraform execution feature is an **experimental local CLI workflow**, not a hosted Terraform Cloud replacement. The browser talks to a separate agent bound to `127.0.0.1`; the agent uses the credentials and environment of the computer running it. Do not expose the agent port publicly or run it on a shared machine.

### 1. Install and verify the local toolchain

Use Node.js 22.12+ and npm 10+. Install a Terraform CLI version compatible with the `required_version` constraints in your configuration. Verify both before opening the app:

```bash
node --version
npm --version
terraform version
npm install
npm run dev
```

In a second terminal, start the agent and copy the one-time bearer token it prints:

```bash
npm run agent
```

Open **Terraform execution**, enter a workspace ID and paste the token. The token is held in browser memory only. Workspace files and the agent's local operational log are stored on the computer running the agent.

### 2. Choose the target deliberately

Before adding provider configuration, verify the intended cloud identity, account/subscription/project, region, credential source and permissions using that provider's CLI. Prefer a disposable sandbox account and short-lived, least-privilege credentials. Keep credentials out of `.tf` files, `.tfvars` files, browser storage and source control. The starter configuration intentionally contains no provider or resource so that selecting a target is a deliberate action.

### 3. Use the reviewed-plan sequence

1. Add the root module files and save them. A save invalidates prior plan approval and execution prerequisites.
2. Run `terraform fmt -check` and correct formatting issues.
3. Run `terraform init` to install the declared providers and modules.
4. Run `terraform validate` to validate configuration and provider schemas.
5. Run `terraform plan` and inspect the generated plan. Pay particular attention to account, region, resource addresses, replacements, deletions, IAM/network exposure and data retention.
6. Run the plan inspection step. InfraSim evaluates its local plan policies and binds apply approval to the exact saved plan SHA-256.
7. Apply only after reviewing the plan, policy findings and target identity, then completing the explicit approval step. Do not treat a clean validation or passing policy heuristic as proof that a change is safe.

Destroy is a separate workflow: generate a destroy plan, inspect it, review every resource and complete its separate destructive confirmation. Never use destroy as a cleanup shortcut on a shared or production account.

### Troubleshooting

- **Agent unreachable:** confirm `npm run agent` is still running on the same computer and listening on `127.0.0.1:4318`. Restart it locally if needed; never bind it to `0.0.0.0` or publish the port.
- **CORS rejected:** use the app origin allowed by `INFRASIM_AGENT_ORIGINS`. For a hosted frontend, explicitly set the exact trusted origin before starting the local agent.
- **401 unauthorized:** paste the current token printed by the agent. A restarted agent may print a new token unless `INFRASIM_AGENT_TOKEN` is deliberately configured in the local environment.
- **Workspace revision conflict:** refresh the workspace, compare the saved file with your unsaved editor changes, and re-apply the intended edits. Do not blindly overwrite a newer revision.
- **Init fails:** check Terraform version, network access to the provider/module registries, provider constraints and proxy configuration. Inspect the command output; do not work around an integrity or signature error by disabling verification.
- **Validate fails:** fix the HCL/provider schema errors shown by the CLI, save the files, then rerun validation and create a fresh plan.
- **Plan is blocked:** inspect every policy finding. Change the configuration intentionally or update policy settings only when you understand the risk and have authority to do so. A blocked plan must not be bypassed by editing the plan artifact.
- **Apply is unavailable:** ensure no file has unsaved changes, the current workspace has a fresh successful plan and inspection, the plan hash matches, and policy evaluation permits apply. Any configuration save requires a new plan and review.
- **Job is interrupted:** reconnect and inspect the workspace job history. An interrupted job is not evidence of success; inspect Terraform state and the cloud target before starting another operation.

The agent's local JSONL log is best-effort operational evidence, not an immutable audit ledger. State backup/restore, remote worker isolation, tenant authorization, signed approvals and managed credential brokering are not provided. Use only disposable infrastructure until those controls are delivered and independently reviewed.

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

Workflow: **Connect → edit/save main.tf → init → validate → plan → inspect show -json → acknowledge plan → confirm apply**. The agent binds approval to the exact binary plan SHA-256 and does not accept arbitrary commands or filesystem paths. It records local workspace and job lifecycle events in a permission-restricted JSONL audit file; this log is not tamper-proof. Read [agent/README.md](agent/README.md) before using cloud credentials.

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

The preview is not a production cloud control plane. It has no multi-user authorization, remote worker isolation, signed approvals, immutable server-authoritative audit events, server-enforced policy-as-code, state backup/restore, cancellation or managed credential broker. The local agent retains a bounded JSONL operational log, and the browser stores a separate best-effort activity list; neither is tamper-proof. Provider/module code executes locally and may access credentials available to the agent process. Use only trusted source, least-privilege short-lived credentials, and non-production infrastructure until those production controls exist. The app does not claim that a plan is safe merely because `terraform validate` succeeds.
