# InfraSim product roadmap

This plan is forward-looking; roadmap items are not current features until implemented and tested.

## Product thesis: explainable infrastructure

A canonical infrastructure model should power the topology editor, Terraform plan review, reachability checks, network-policy decisions, subnet plans, cost assumptions, drift comparisons and failure scenarios. Every finding should identify what happened, why it matters, the affected resources and a recommended next step.

## Stage 1 — Local engineering studio (implemented baseline)

The modular Next.js feature structure, topology studio, deterministic scenarios/simulation, project-keyed browser storage, import review, governance heuristics, state backup inspection, local Terraform execution page with multi-file editor, selectable workspaces, workspace revision conflict detection, local job history, local agent job lifecycle, exact-plan SHA checks, separate destroy workflow, and local audit views exist. This is a developer-preview baseline, not a production infrastructure control plane.
- Guided onboarding and reusable feature architecture.
- Import review with validation and source provenance.
- Shared topology model across visualisation, network tools and simulations.
- Reproducible simulation snapshots and exportable reports.
- Robust validation, loading, empty and error states.

## Stage 2 — Team collaboration
- Server-backed projects and environments.
- Authentication, organisations, membership and role-based permissions.
- Review comments, approvals and immutable audit events.
- Snapshot comparison and asynchronous import/report processing.

## Stage 3 — Read-only cloud intelligence
- OIDC/AssumeRole connectors with external IDs and short-lived credentials.
- Resource inventory snapshots with account and region provenance.
- Drift comparison between Terraform plans, observed state and approved baselines.
- Provider pricing with region, currency, timestamp and transparent assumptions.
- Scheduled read-only refresh and notification rules.

## Stage 4 — Controlled changes
- Signed plan review artifacts and policy gates.
- Isolated execution workers and explicit scoped approvals.
- Blast-radius summaries, audit logging and rollback planning.
- Terraform apply only after tenant, credential and operational controls are production-ready.
- Versioned AutoDeploy adapter.

A roadmap stage is complete only when its data model, security boundary, tests, documentation, error handling and operational ownership exist. A disabled button or UI mock is not implementation.
