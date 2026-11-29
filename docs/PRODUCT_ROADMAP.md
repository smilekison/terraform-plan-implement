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

## Stage 5 — Operational readiness (Phase F)

This phase turns the local developer preview into a safer, diagnosable engineering workflow. It does not claim multi-tenant production readiness.

- Provider-neutral first-run project and explicit target-account/region preflight.
- Local toolchain readiness and capability diagnostics with actionable remediation.
- Workspace-aware configuration and run history with recoverable terminal metadata.
- Real Terraform state JSON inspection: resource inventory, instance counts, provider provenance, state lineage and serial.
- State backup checksum verification against an independently trusted digest; no browser-side state mutation.
- Clear job cancellation, interrupted-run recovery and state reconciliation guidance.
- Plan review UX that makes create/update/delete/replace actions and policy findings legible.
- Reproducible first-run instructions and troubleshooting for agent connectivity, CORS, token, revision, init, validate, plan and approval failures.

**Acceptance gate:** CI lint, typecheck, unit tests, agent tests, production build, Docker build and container health smoke test pass; state parser has malformed-input coverage; cancellation/restart behaviour is tested; no credentials are stored in the browser or repository. Actual cloud verification remains an explicit manual exercise in a disposable account.

## Stage 6 — Complete operator experience (Phase G)

- Feature-oriented pages remain thin route compositions; execution, state, policy and run-history experiences stay separate modules.
- Guided workflow from project/workspace creation through configuration, formatting, init, validation, plan, review and explicit apply.
- Consistent loading, empty, success, warning, error, disabled and interrupted states for user actions.
- Selected execution history displays lifecycle metadata and explains when logs cannot be recovered after agent restart.
- State inventory and plan review link resource identities back to the topology model as a future integration target; no synthetic live-cloud claims.
- Responsive layouts, keyboard navigation, form labels, screen-reader status announcements and useful copy/export actions.
- One-click export of diagnostic bundles that exclude tokens, secrets, provider credentials and state contents.
- Product documentation clearly marks local-only, simulated, experimental and production-backed capabilities.

**Acceptance gate:** every visible primary action is wired to working behaviour or explicitly labelled unavailable; no placeholder buttons; critical journeys have focused tests; docs describe exactly what is implemented; all quality and container checks pass.

## Stage 7 — Production control plane (future; not part of Phase F/G completion)

Multi-user organisations/RBAC, durable tenant-isolated server persistence, immutable audit, signed approvals, OIDC credential brokering, isolated remote workers, managed Terraform state, server-side policy gates, cloud inventory connectors and support/incident operations require a separate security architecture and release programme. Local-agent improvements must not be marketed as substitutes for these services.

A roadmap stage is complete only when its data model, security boundary, tests, documentation, error handling and operational ownership exist. A disabled button or UI mock is not implementation.
