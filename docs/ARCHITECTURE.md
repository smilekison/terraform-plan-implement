# Architecture

## Architectural style
InfraSim is a modular monolith. The Next.js App Router is the application shell and HTTP boundary; the framework-independent TypeScript core owns domain contracts and deterministic infrastructure logic. Product capabilities are vertical slices under `src/features`.

## Dependency direction
- `src/app/**` owns URLs, metadata and route boundaries. Page files compose features and stay thin.
- `src/features/**` owns capability-specific UI, forms, state, view models and orchestration.
- `src/components/ui/**` owns reusable presentation primitives; `src/components/layout/**` owns the shared navigation shell.
- `src/lib/**` owns browser adapters and application utilities.
- `packages/core/**` owns framework-independent domain contracts, schemas and deterministic business rules.
- API handlers validate untrusted input at the HTTP boundary before calling core logic.

## Recommended feature module
```text
src/features/<feature>/
  components/       # Feature-only UI
  model/            # State hooks and selectors
  services/         # Application orchestration/adapters
  schemas/          # Boundary validation
  types/            # Feature contracts
  index.ts          # Public feature exports
```
Only create directories with real content. Keep small modules simple; split when a capability grows. Do not import React, Next.js, browser APIs or provider SDKs into core.

## Core modules
- `domain.ts`: infrastructure resource, link, scenario, event, metric and result contracts.
- `topology/`: graph integrity, validation and drift comparison.
- `network/`: reachability, IPv4 CIDR logic, route/policy evaluation and bounded subnet planning.
- `simulation/`: deterministic logical simulation and event generation.
- `scenarios/`: controlled deterministic fault profiles.
- `importers/`: static Terraform plan JSON parsing.
- `schemas/`: runtime request contracts.

## Execution and data semantics

The local Terraform agent exposes a monotonically increasing workspace revision. Source reads return the current revision, and writes from the browser must include that revision. A stale write is rejected with HTTP 409 instead of silently replacing a newer configuration. The UI labels unsaved editor state and clears it only after a confirmed save.
Terraform plan import treats plan JSON as untrusted input data. It does not run Terraform commands, providers, provisioners or modules. Network policy evaluation is a deterministic model, not packet-level or cloud-provider execution. Scenario and simulation metrics are synthetic/local. The application does not mutate real infrastructure.

Projects, topology, policies, scenarios, simulation history and onboarding progress are currently browser-local. The storage adapter handles invalid JSON, validation failures and unavailable/quota-limited browser storage. This is not server-side backup or multi-user collaboration. The Terraform execution agent keeps a bounded local JSONL job/workspace event log; the browser keeps a separate best-effort activity ledger. Neither ledger is immutable or authoritative for a team.

## Product differentiation
InfraSim's intended advantage is explainability through a shared infrastructure model: topology, Terraform import review, reachability, network policy traces, subnet planning, cost assumptions, drift comparison and failure scenarios should describe the same resources and links. Findings should say what happened, why it matters, where it happened and what an engineer can do next.

## Production roadmap
Before multi-user production use, implement server persistence, authentication, tenant isolation, RBAC and immutable audit events. Cloud connectors must start read-only, use OIDC/AssumeRole with external IDs and short-lived credentials, and record account/region provenance. Any write operation requires isolated workers, scoped approval, policy gates, audit trails and blast-radius summaries. AutoDeploy remains optional and should integrate through a versioned adapter contract.
