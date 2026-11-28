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
- `network/`: directed logical reachability.
- `simulation/`: deterministic logical simulation and event generation.
- `scenarios/`: controlled logical fault profiles.
- `importers/`: static Terraform plan JSON parsing.
- `schemas/`: runtime request contracts.
- `fixtures/`: deterministic demo topology.

## Current execution semantics

The current engine performs logical graph checks. It does not implement AWS route-table evaluation, security-group state tracking, NACL ordering, packet-level simulation, TCP state machines, or live cloud observation. Scenario profiles are deterministic approximations and are labelled as such in the UI. No Terraform command is invoked and no infrastructure is mutated.

## API boundary

All API endpoints validate payloads before invoking core logic. The v1 API currently exposes health, OpenAPI, topology validation, logical simulation, scenario execution, and network reachability.

## Persistence roadmap

The topology editor stores its current graph in browser local storage. Project, environment, scenario, and simulation history data remain demo/session data. Before multi-user production use, add PostgreSQL persistence, tenant isolation, authentication, RBAC, audit events, and background workers.

## Production integration roadmap

Cloud provider access must be implemented as a separate connector boundary with short-lived credentials, explicit external IDs, read-only defaults, and auditable scopes. AutoDeploy remains optional and must integrate through a versioned external API or plugin contract.
