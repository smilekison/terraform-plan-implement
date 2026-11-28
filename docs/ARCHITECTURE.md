# Architecture

## Architectural style

InfraSim starts as a modular monolith. The Next.js web application hosts route handlers, while the pure TypeScript core package owns domain contracts and deterministic simulation logic. Modules communicate through typed domain contracts rather than importing UI code into the engine.

## Dependency direction

- App routes compose feature modules.
- Feature modules may consume shared UI, application utilities, and core contracts.
- Core domain modules do not import Next.js, React, browser APIs, or application feature code.
- API handlers validate untrusted input at the boundary with Zod before calling core functions.
- Renderers consume topology data; they do not calculate network behaviour.

## Core modules

- `domain.ts`: infrastructure, scenario, event, metric, and result types.
- `topology/`: graph integrity and model validation.
- `network/`: directed logical reachability, IPv4 CIDR parsing/containment/overlap, explainable route-table selection, ordered stateless network ACL evaluation, stateful security-group permission checks, and bounded subnet planning.
- `simulation/`: deterministic logical simulation and event generation.
- `scenarios/`: controlled logical fault profiles.
- `importers/`: static Terraform plan JSON parsing.
- `schemas/`: runtime request contracts.
- `fixtures/`: deterministic demo topology.

## Current execution semantics

Terraform plan import maps supported resource objects and reconstructs dependency edges from explicit configuration references when both endpoints are supported and present in the plan. It does not infer provider-specific routing/security semantics. The network policy evaluator models longest-prefix IPv4 route selection, blackhole targets, ordered network ACL rules and allow-only security-group rules for new TCP, UDP or ICMP connections. It checks source egress and destination ingress controls and emits an ordered explanation trace. It does not emulate packet transmission, NAT translation, ephemeral return-port state, IPv6, ICMP type/code, provider control planes or live cloud observation. The subnet planner computes aligned child CIDRs and host capacity with an allocation cap. Scenario profiles are deterministic approximations and are labelled as such in the UI. Simulation output includes a step-through event trace and synthetic latency/utilisation metrics for visual review. No Terraform command is invoked and no infrastructure is mutated.

## API boundary

All API endpoints validate payloads before invoking core logic. The v1 API currently exposes health, OpenAPI, topology validation, logical simulation, scenario execution, network reachability, network policy evaluation, and bounded subnet planning.

## Persistence roadmap

The topology editor stores its current graph in schema-validated browser local storage. Network policy profiles are also saved in browser local storage and can be imported or exported as JSON. The 2D editor, 3D renderer, Terraform import flow, and simulation runner share the active topology. Project, environment, scenario, and simulation history data remain browser-local/demo data. Before multi-user production use, add PostgreSQL persistence, tenant isolation, authentication, RBAC, audit events, and background workers.

## Production integration roadmap

Cloud provider access must be implemented as a separate connector boundary with short-lived credentials, explicit external IDs, read-only defaults, and auditable scopes. AutoDeploy remains optional and must integrate through a versioned external API or plugin contract.

## Application feature layout

A feature is a vertical slice of one user capability. Route files under `src/app` stay intentionally thin and import a public feature entry point. Network exploration, network policy evaluation and subnet planning are grouped together under `src/features/network`, not mixed into topology editor components. Feature-owned components and state live with the feature; cross-feature primitives live under `src/components` and `src/lib`.

Recommended module shape:

```text
src/features/<feature>/
  components/       # Feature-only React components
  model/            # State hooks, selectors, view models
  services/         # App orchestration and adapters
  schemas/          # Runtime validation at feature boundaries
  types/            # Feature-specific TypeScript types
  index.ts          # Explicit public exports
```

Not every feature needs every directory. Avoid empty folders and avoid creating abstractions for one-off code. Keep the domain engine under `packages/core` and framework adapters in `src`.

## Network engineering workspace

Network-specific UI lives under `src/features/network/`; topology editing and 3D rendering remain under `src/features/topology/`. Both feature areas consume the pure network/domain engines under `packages/core/src/network/`. Route handlers validate JSON with Zod at the boundary and call the same core functions as the local UI.

## Shared topology workspace

`src/features/topology/model/use-topology-model.ts` is the local-first persistence adapter for the active topology. The editor writes the canonical model; the 3D renderer, network path explorer, Terraform import flow, dashboard, and simulation configuration read or update it. The key is versioned so a future migration can safely evolve the browser storage contract. This adapter is an application concern and is intentionally outside `packages/core`.
