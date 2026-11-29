# InfraSim Local Terraform Agent (experimental)
A separate localhost-only process. It is not part of Next.js and must never be exposed publicly.

## Requirements
Node.js 22+, Terraform CLI on PATH, and reviewed Terraform configuration in a managed workspace. Cloud credentials are inherited from the agent process environment; prefer short-lived role credentials.

## Start
```bash
npm run agent
```
The agent binds only to 127.0.0.1:4318, prints a bearer token at startup, and stores files under ~/.infrasim/workspaces. Configure INFRASIM_AGENT_TOKEN, INFRASIM_AGENT_PORT, INFRASIM_AGENT_WORKSPACE_ROOT and exact comma-separated INFRASIM_AGENT_ORIGINS as needed. Never bind to 0.0.0.0 or proxy this port to the internet.

## API
Except GET /health, requests require Authorization: Bearer <token>.
- POST /v1/workspaces: {"workspaceId":"demo"}
- POST /v1/jobs: {"workspaceId":"demo","action":"init|validate|plan|show|apply"}
- GET /v1/jobs/:jobId
- GET /v1/workspaces

Commands are allowlisted, spawned without a shell, use a 15-minute timeout, cap logs at 1 MB and enforce one running job per workspace. The only writable path is a generated workspace below the configured root. Terraform configuration is executable code: review it and trust its provider/module sources before execution.

## Workflow
Register workspace, place main.tf in it, then run init → validate → plan. The plan is saved to .infrasim/approved.tfplan and SHA-256 is returned. Review with show using the exact planSha256, then apply only with that exact SHA and approved:true. Terraform handles backend state locking. Agent approval metadata is memory-only; restart invalidates approvals and requires a new plan.

## Important limitations
Developer preview only. No multi-user RBAC, signed approvals, durable audit events, policy-as-code gates, state backup/restore, job cancellation, production worker isolation or production support. Do not use it for production infrastructure. Never send secrets in request bodies. The agent passes a restricted set of AWS credential environment variables to Terraform and does not accept arbitrary commands or paths.
