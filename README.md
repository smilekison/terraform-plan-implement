# InfraSim

InfraSim is a local-first infrastructure design, Terraform plan analysis and failure-simulation workspace. Its differentiator is explainable infrastructure engineering: engineers can design a topology, inspect connectivity, test failure scenarios, compare changes and export the reasoning behind a result. AutoDeploy can integrate later as an external product; InfraSim has no runtime dependency on AutoDeploy.

## What is included

- Modular Next.js App Router application, with page composition under `src/app` and feature implementations under `src/features`.
- Responsive application shell, global project/environment selectors, shared UI primitives and keyboard-accessible navigation.
- Independent local topology model per project, with one-time migration of the previous single-topology storage key.
- Interactive 2D React Flow editor and 3D topology renderer reading the same project model.
- Terraform plan JSON parser for supported AWS resource types. It is static analysis; no Terraform CLI or provider is executed.
- Project-specific scenario libraries, target validation, deterministic logical simulation and project/environment/scenario-tagged run history.
- Project-specific cost assumptions using user-entered unit rates, not invented live provider prices.
- Project-specific saved drift baselines and validated snapshot comparison reports.
- Project-scoped dashboard, simulation history, Insights and downloadable evidence reports.
- Workspace JSON export and restore containing project-keyed topologies/scenario libraries, environments, context mappings, active selections, preferences and simulation history.
- API routes for health, OpenAPI, topology validation, simulation, scenario execution, reachability, network policy evaluation and subnet planning.
- Docker production image and GitHub Actions checks for dependency audit, lint, typecheck, unit tests, production build, Docker build and HTTP health smoke test.

## Feature-oriented structure

```text
src/
  app/                         # Thin route composition
  components/
    layout/                    # AppShell, Sidebar, WorkspaceHeader
    ui/                        # Shared design-system primitives
  features/
    dashboard/
    environments/
    imports/                   # Terraform plan review
    insights/
    integrations/
    network/                   # Reachability, policies, subnet, costs, drift
    projects/
    scenarios/
    security/
    settings/
    simulations/
    topology/
      model/                    # Project-keyed topology repository + hook
  lib/
    storage/                    # Validated, key-aware browser persistence
    workspace/                  # Workspace contracts, selection store, backup validation
packages/
  core/
    src/
      cost/
      fixtures/
      importers/
      network/
      scenarios/
      schemas/
      simulation/
      topology/
      domain.ts
```

## Run locally

Requires Node.js 22.12+ and npm 10+.

```bash
npm install
npm run dev
```

Quality commands:

```bash
npm run lint -- --max-warnings=0
npm run typecheck
npm run test
npm run build
```

Open http://localhost:3000.

## Docker

```bash
docker build -t infrasim:local
docker run --rm -p 3000:3000 infrasim:local
```

## Trust boundaries and roadmap

This first release is a local-first modelling and simulation studio, not a cloud control plane. Topologies, custom scenarios, cost assumptions, drift baselines and simulation history are project-scoped in browser storage. Workspace export/restore preserves project separation. Data is not synced to a server, account or another browser.

Terraform plan JSON is parsed as data. InfraSim does not execute `terraform init`, `validate`, `plan`, `apply` or `destroy`, invoke providers, contact cloud APIs or mutate infrastructure. CPU, memory, request and latency charts use generated synthetic samples, not observed telemetry. Cost numbers come from user-entered assumptions rather than live provider price feeds. Drift comparison is between local topology snapshots, not a live inventory scan.

A real Terraform execution workflow should be delivered through a separate local execution agent. It must isolate working directories, allowlist commands, cap execution time and output, redact secrets, handle backend state and locking, use short-lived credentials, and require explicit human approval tied to the exact saved plan before any `apply` or `destroy`. The browser and Next.js request process must not expose provider credentials or arbitrary shell access.
