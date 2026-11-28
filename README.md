# InfraSim

InfraSim is a standalone-first infrastructure design and simulation workspace. It helps engineers model infrastructure, inspect connectivity, run local validation scenarios, and review simulation events. AutoDeploy is an optional external integration, not a runtime dependency.

## Current implementation

- Next.js App Router application with a responsive dark engineering workspace.
- Separate feature modules and routes for dashboard, projects, simulations, topology, network engineering, infrastructure, scenarios, environments, insights, integrations, security, and settings.
- Shared navigation shell, page headers, statistics components, and design tokens.
- Route-level loading skeletons, error recovery, keyboard skip navigation, and baseline security response headers.
- Typed infrastructure resource, connection, scenario, event, metric, and result contracts.
- Topology validation for duplicate identifiers, broken links, self-links, missing subnet CIDRs, ingress, and security boundaries.
- Local simulation runner that produces an event sequence, metrics, and a validation summary.
- Directed network reachability checks with optional protocol filters.
- Network Policy Lab with longest-prefix route selection, blackhole detection, ordered network ACL evaluation, stateful security-group permission checks, and explainable decision traces.
- Saved, imported, and exported network policy profiles stored locally in the browser workspace.
- IPv4 subnet planner with bounded CIDR splitting, address-capacity summaries, and JSON export.
- IPv4 CIDR parsing, containment, overlap utilities, and invalid-CIDR topology findings.
- Deterministic scenario runner for availability-zone failure, database latency, ingress review, and NAT outage profiles.
- Interactive 3D topology view using React Three Fiber and Drei, driven by the same saved topology as the 2D editor.
- Validated topology JSON import/export and editable resource properties.
- Simulation event timeline replay plus latency and resource-utilisation charts (synthetic logical metrics).
- Safe static Terraform plan JSON importer for supported AWS resource types, with dependency edges reconstructed from explicit configuration references (including nested modules) where both endpoints are imported; no Terraform commands or providers are executed.
- Versioned API routes for health, OpenAPI, topology validation, simulation, scenario execution, reachability, network policy evaluation, and subnet planning.
- Browser-local persistence for the canonical topology model, projects, environments, scenarios, simulation history, and workspace name. The 2D editor, 3D renderer, and simulation runner share that topology model.
- Demo infrastructure topology and scenario fixtures.
- Unit tests for topology validation and simulation output.
- Docker production container.

## Project structure

```text
src/
  app/                    # Route composition only
  components/
    layout/                # Application shell and navigation
    ui/                    # Reusable UI components
  features/
    dashboard/
    environments/
    infrastructure/
    insights/
    integrations/
    network/                 # Reachability, policy lab, subnet planning
    projects/
    scenarios/
    security/
    settings/
    simulations/
    topology/
  lib/                     # App-level fixtures and helpers
packages/
  core/
    src/
      fixtures/
      importers/
      network/                # CIDR, reachability, policy evaluation, subnet planner
      scenarios/
      schemas/
      simulation/
      topology/
      domain.ts
```

## Run locally

Requires Node.js 20.9+ (Node 22 recommended) and npm 10+.

```bash
npm install
npm run dev
```

Quality commands:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Open http://localhost:3000.

## Run with Docker

```bash
docker build -t infrasim:local .
docker run --rm -p 3000:3000 infrasim:local
```

## Important scope and safety notes

This initial version is a local simulation and UI foundation. Demo dashboard metrics are illustrative, not live service telemetry. The network policy engine performs deterministic IPv4 route and policy evaluation for a new connection; it is not a packet-level simulator or a live cloud control plane. Terraform import adds supported resources to the active local topology after review. Dependency reconstruction is limited to explicit configuration references between supported imported resources; resources are still stored in the browser-local workspace rather than a server-backed project. Terraform and cloud connections are not applied or queried. Policy profiles, projects and simulation history remain browser-local. No real infrastructure is mutated.

Before introducing live AWS connections, add short-lived AssumeRole credentials, explicit external IDs, read-only defaults, tenant-scoped authorization, audit logging, isolated workers, and opt-in write capabilities.
