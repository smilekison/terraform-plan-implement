# InfraSim product roadmap

This roadmap describes the staged path from a local infrastructure workbench to a credible engineering platform. It does not claim future capabilities are already implemented.

## Product principles

- Infrastructure changes should be understandable before they are applied.
- Every decision should be explainable and traceable to source input.
- The local simulation engine remains usable without cloud credentials.
- Cloud connectivity starts read-only, short-lived and explicitly scoped.
- A guided first-run experience is a core product workflow.

## Differentiation: explainable infrastructure

A canonical infrastructure model should feed topology views, network-policy traces, subnet planning, cost assumptions, drift comparisons and failure scenarios. A finding should explain what happened, why it matters, which resources are involved and what action an engineer can take next.

## Delivery stages

### Stage 1 — Reliable local studio
- Modular features and reusable interface primitives.
- Guided onboarding and reproducible demo workspace.
- Import review with source provenance and validation.
- One canonical model shared by topology, policy, subnet, drift, scenario and cost tools.
- Exportable reports and reproducible simulation snapshots.

### Stage 2 — Team workflows
- Server-backed workspaces and project persistence.
- Authentication, organizations, membership and role-based access.
- Comments, review assignments, approvals and immutable audit events.
- Snapshot comparison and background jobs for large imports/reports.

### Stage 3 — Read-only cloud intelligence
- OIDC/AssumeRole connectors with external IDs and short-lived credentials.
- Resource inventory snapshots with account and region provenance.
- Drift analysis between plans, observed snapshots and approved baselines.
- Provider-rate data with region, currency, pricing timestamp and assumptions.
- Scheduled read-only refresh and notifications.

### Stage 4 — Controlled change operations
- Signed, immutable plan review artifacts.
- Policy-as-code gates and approvals.
- Isolated execution workers, scoped credentials and blast-radius summaries.
- Terraform apply only after audit, tenancy and credential boundaries are production-ready.
- Rollback planning and a versioned AutoDeploy adapter.

## Release gate

A stage is complete only when its data model, security boundary, tests, documentation, error states, telemetry and operational ownership exist. UI placeholders alone do not count as implementation.
