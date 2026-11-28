# ADR 0001: Modular monolith with a pure infrastructure core

- Status: Accepted
- Date: 2026-11-28

## Context

InfraSim needs several engineering workspaces without coupling domain rules to React, Next.js or individual cloud providers. A premature microservice split would add operational complexity before product boundaries stabilise.

## Decision

Use Next.js as the application shell and API boundary, feature folders as vertical slices, and `packages/core` as a framework-independent TypeScript domain package. Keep cloud connectors behind explicit adapters and introduce server persistence independently from browser-local adapters.

## Consequences

- Feature work can ship independently while sharing typed domain logic.
- Core algorithms remain testable without a browser or cloud account.
- PostgreSQL, workers and provider connectors can be added without rewriting feature UI.
- Importers must not execute untrusted Terraform code; simulation must not mutate external infrastructure.
- Cross-feature imports should use public feature entry points to avoid circular dependencies.
