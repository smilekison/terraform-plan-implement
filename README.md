# InfraSim

A standalone-first infrastructure design, simulation, and validation workspace. AutoDeploy is an optional integration, not a runtime dependency.

## Product direction

InfraSim helps platform and cloud engineers model infrastructure, validate network reachability, run deterministic scenarios, inspect events and metrics, and later connect observed AWS infrastructure. The product separates topology, simulation, visualization, scenarios, and integrations into independently evolving modules.

## First release

The initial release establishes a polished web workspace with:
- Dashboard and project overview
- Infrastructure topology workspace with editable nodes and links
- Deterministic network reachability checks
- Scenario library and simulation runs
- Event timeline and run metrics
- Environments, reports, settings, and integration areas
- Standalone operation with optional AutoDeploy connection point

## Architecture

The application is a modular monolith at the start:
- `apps/web`: Next.js application and route composition
- `packages/core`: domain types, topology operations, and simulation rules
- `packages/ui`: shared design system primitives
- `packages/config`: shared TypeScript and tooling configuration

This keeps deployment straightforward while preserving strong module boundaries. Simulation workers, AWS connectors, and external adapters can be extracted when load and product requirements justify it.

## Development

Requirements: Node.js 20.9+ and npm 10+.

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
```

## Safety

The first release is a local simulation and planning tool. It does not apply Terraform, change cloud resources, or claim live AWS telemetry. Live cloud integration must use explicit opt-in, least-privilege credentials, and auditable operations.
