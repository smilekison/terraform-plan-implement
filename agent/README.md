# InfraSim Local Terraform Agent (experimental)

A separate localhost-only process. The Next.js app never executes shell commands. Cloud credentials are inherited by the separate localhost agent process and are not sent from the browser.

## Requirements

- Node.js 22.12+ and npm 10+
- Terraform CLI installed and available on the agent process PATH
- A reviewed Terraform root module
- Cloud credentials configured on the same computer that starts the agent (AWS environment credentials or an AWS profile are passed through)

## Start the application and agent

Terminal 1:
```bash
npm install
npm run dev
```

Terminal 2:
```bash
npm run agent
```

The agent binds only to `127.0.0.1:4318`, prints a randomly generated bearer token, and stores workspace files below `~/.infrasim/workspaces`. Copy the token into the Terraform execution page. The web app keeps it in memory only.

For a local browser at `http://localhost:3000`, the default CORS allowlist is already configured. For a hosted web app, explicitly add its exact HTTPS origin:
```bash
INFRASIM_AGENT_ORIGINS="https://your-infrasim-domain.example" npm run agent
```
Never use a wildcard origin, bind to `0.0.0.0`, publish port 4318, or proxy this agent to the internet.

## First execution

1. Open **Terraform execution** in InfraSim.
2. Paste the bearer token printed by the local agent, then click **Connect agent**.
3. The starter `main.tf` is deliberately provider-neutral and creates no resources. Add a provider and resources only after confirming the target account, region and credential source.\n4. Click **Check Terraform installation** and confirm the version shown is available to the agent. If the check fails, install Terraform or correct the agent PATH before proceeding.
4. Save configuration to the local workspace.
5. Run `terraform init`, then `terraform validate`, then create a `terraform plan`.
6. Inspect the saved binary plan through `terraform show -json`. Review the resource addresses, action counts, cloud account, and region.
7. Tick the review acknowledgement, then use the separate final **Apply reviewed plan** confirmation only when you intend to mutate real infrastructure.

Normal plans are saved as `.infrasim/approved.tfplan`; destroy plans use `.infrasim/destroy.tfplan` and a distinct destroy approval flag. InfraSim displays its SHA-256 and sends that exact hash with show/apply requests. The agent re-hashes the saved plan before either operation and only accepts apply with `approved: true`. Configuration changes invalidate the displayed approval and require a new plan.

## Agent API

All routes except `GET /health` require `Authorization: Bearer <token>`. `POST /v1/workspaces` is the only route that creates/registers a workspace; file and job routes return `404` for an unregistered ID.

- `POST /v1/workspaces` — create/register a workspace
- `GET /v1/terraform/version` — authenticated Terraform CLI version preflight; returns only a version string or actionable missing-binary detail\n- `GET /v1/workspaces` — list in-memory registered workspaces
- `GET /v1/workspaces/:id/files` — list supported Terraform files
- `GET /v1/workspaces/:id/files/:name` — read an existing supported `.tf` file without overwriting it
- `POST /v1/workspaces/:id/files` — write a UTF-8 `.tf` file (simple filename only, 1 MB maximum)
- `POST /v1/jobs` — start an allowlisted `fmt|init|validate|plan|show|apply|destroy-plan|show-destroy|apply-destroy` command
- `GET /v1/jobs/:jobId` — retrieve status and capped output\n- `GET /v1/audit?workspaceId=<id>` — retrieve up to 2,000 recent local agent audit events (no Terraform source or command output)\n\nAgent audit events are appended to `~/.infrasim/agent-data/audit.jsonl` with owner-only file permissions. This is a local operational log, not a cryptographically immutable or multi-tenant audit service.

The agent uses `spawn` with `shell: false`, has a 15-minute job timeout, caps output at 1 MB, permits only one running job per workspace, and exposes no arbitrary command or path input. File writes invalidate the saved plan hash.

## Important limitations and safety

This is a single-user developer preview, not a production runner. Terraform providers, provisioners and modules are executable code; only execute configurations and sources you trust. Pin providers and modules, inspect configuration, and prefer short-lived cloud credentials with least privilege. Do not commit secrets or hard-code credentials.

The current UI provides a multi-file `.tf` editor for root-module files; the agent rejects `.tfvars`, secret files and binary files. Pass provider credentials through the environment/profile of the local agent. The agent currently forwards a limited set of AWS credential and region environment variables.

Job and approval metadata are in memory. Restarting the agent invalidates registered jobs and saved-plan approvals; run init/validate/plan again. The preview includes user-requested job cancellation and local state-backup inspection/checksum verification, but not state backup creation from a backend, state restoration, multi-user RBAC, signed approvals, immutable audit events, server-enforced policy-as-code, remote worker isolation, remote execution or a production support boundary. Do not use it as a production multi-tenant deployment service.
