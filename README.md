# InfraSim

InfraSim is a standalone-first infrastructure design and simulation workspace. It helps engineers model infrastructure, inspect connectivity, run local validation scenarios, and review simulation events. AutoDeploy is an optional external integration, not a runtime dependency.

## What is included

- Next.js App Router application with a responsive, keyboard-accessible engineering workspace.
- Separate feature modules and routes for dashboard, projects, simulations, topology, network engineering, infrastructure, scenarios, environments, insights, integrations, security, and settings.
- Shared application shell, navigation, page headers, UI primitives, and design tokens.
- Typed infrastructure resource, connection, scenario, event, metric, and result contracts.
- Topology validation, directed network reachability, IPv4 CIDR utilities, subnet planning, and explainable network policy evaluation.
- Interactive 2D topology editor and 3D visualisation driven by the same saved topology model.
- Safe static Terraform plan JSON importer for supported AWS resources. Terraform is parsed as data and never executed.
- Deterministic local simulation engine with validation events, timeline stepping, and generated sample metric series (not live performance measurements).
- Built-in failure profiles and user-defined scenarios for resource failure, degradation, and synthetic latency injection.
- Projects, active project/environment selection, scenario definitions, simulation history, and preferences stored in the browser.
- Insights and reports calculated from the saved local topology and actual recorded local simulation runs.
- Downloadable text findings report, JSON simulation result export, topology export, and versioned JSON workspace snapshot backup.
- Versioned workspace import validation helpers; a guided UI to restore/merge an exported workspace is not yet included.
- API routes for health, OpenAPI, topology validation, simulation, scenario execution, reachability, network policy evaluation, and subnet planning.
- Production Docker container and GitHub Actions checks for audit, lint, typecheck, unit tests, build, Docker build, and HTTP smoke test.

## Feature structure

```text
src/
  app/                       # Route composition only
  components/
    layout/                   # App shell, sidebar, workspace header
    ui/                       # Shared UI primitives
  features/
    dashboard/
    environments/
    infrastructure/
    insights/
    integrations/
    network/                  # Reachability, policy lab, subnet planning
    projects/
    scenarios/
    security/
    settings/
    simulations/
    topology/
      model/                  # Canonical topology persistence hook
  lib/
    storage/                  # Validated browser persistence
    workspace/                # Workspace contracts, export, validation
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
docker build -t infrasim:local .
docker run --rm -p 3000:3000 infrasim:local
```

## Scope and trust boundaries

This release is a local-first design and simulation studio, not a production cloud control plane. Project and environment selections are saved locally, but project contexts currently share one topology model; independent per-project topology snapshots and team collaboration are not implemented. Browser storage is not a cross-device backup: use the workspace JSON export to retain a copy.

Terraform JSON import does not execute Terraform, invoke providers, or mutate infrastructure. Simulation is deterministic logical analysis; chart values for CPU, memory, requests, and latency are generated synthetic samples rather than real measurements. The app does not monitor production SLAs, query connected AWS accounts, certify compliance, or automatically remediate resources. Insights and reports are derived only from the current saved local topology and recorded local simulation runs.

Before adding live provider connections, implement read-only credential isolation, short-lived AssumeRole sessions, external IDs, scoped authorization, audit trails, rate limits, and explicit opt-in write capabilities.
