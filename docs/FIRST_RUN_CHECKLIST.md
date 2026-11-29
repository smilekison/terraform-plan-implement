# First-run and release checklist

## Try InfraSim locally

1. Install Node.js 22.12+ and npm 10+.
2. Run `npm install`.
3. Start with `npm run dev` and open `http://localhost:3000`.
4. Open Projects, create a project, and make it active in the global workspace header.
5. Open the topology editor, add resources, connect them, rename resources and save the model.
6. Switch to another project in the global header. Its topology should be an independent empty starter model; switch back and verify the first project's model is unchanged.
7. Open the 3D view and verify it renders the same model as the selected project's 2D editor.
8. Run a baseline simulation and inspect its findings, synthetic charts and event timeline. The run is saved with its project and environment IDs.
9. Create a scenario targeting a resource in this project, run it, then switch projects and confirm the scenario library is separate.
10. Open the cost model, enter your own rates, and confirm the saved assumptions are isolated by project.
11. Save an approved drift baseline, change the topology and compare it against the saved baseline.
12. Open **Terraform execution**. Install Terraform locally, start `npm run agent` in a second terminal, copy the bearer token, choose a workspace ID, and connect. Run **Check Terraform installation** and confirm the reported version before proceeding.
13. Review the starter `main.tf`: it uses the built-in `terraform_data` resource and changes local Terraform state only. It does not provision cloud infrastructure. Save it to the local agent workspace.
14. Run `terraform fmt -check`, `terraform init`, `terraform validate`, and `terraform plan` in order. The editor indicates unsaved changes; saves are guarded by a workspace revision and reject stale writes. The agent stores the binary plan and returns its SHA-256. Use **Inspect** to review the exact saved plan JSON and resource actions. Check the account, region, resource addresses, replacements/deletions and policy findings.
15. For the local-only `terraform_data` example, apply changes only the local state file. For any real provider, use a non-production test environment, tick the review acknowledgement and complete the final apply confirmation. Destroy uses a separate destroy plan and explicit destructive confirmation. Never use production credentials for the first run.
16. Alternatively, generate Terraform plan JSON with `terraform show -json plan.out`, upload it to **Terraform import**, and review resource mapping before adding anything to the active project topology. This import route parses JSON only and does not execute Terraform.
17. Open Insights for the project and export its evidence report.
18. In Settings, export a workspace JSON backup, then restore it into the browser after confirming replacement. Verify multiple project topologies remain separate after restore.

## Real Terraform execution: safety verification

Before running Terraform against any account:

- [ ] Confirm the installed Terraform version satisfies the configuration's `required_version`.
- [ ] Confirm the active cloud identity, account/subscription/project and region from the provider CLI.
- [ ] Use a disposable sandbox and least-privilege, short-lived credentials.
- [ ] Keep credentials out of Terraform files, browser storage and Git.
- [ ] Review all provider and module sources before `terraform init`; provider and module code runs on the local machine.
- [ ] Run fmt, init, validate and plan in order; inspect the exact saved plan and its resource actions.
- [ ] Review replacements, deletions, IAM changes, network exposure, data retention and estimated cost.
- [ ] Treat policy findings as useful controls, not a guarantee of safety.
- [ ] Re-plan and re-inspect after any file save; old approvals must not be reused.
- [ ] Only apply a reviewed saved plan after explicit confirmation. Use the separate destroy flow only after reviewing each target.

For a disconnected agent, CORS rejection, expired token, revision conflict, failed init/validate, blocked policy or interrupted job, follow the troubleshooting guide in the README. An interrupted operation must be reconciled against Terraform state and the cloud account before retrying.

## Automated quality checks

```bash
npm run lint -- --max-warnings=0
npm run typecheck
npm run test
npm run build
docker build -t infrasim:local .
docker run --rm -p 3000:3000 infrasim:local
```

GitHub Actions runs production dependency audit, lint, typecheck, unit tests, production build, Docker image build and HTTP health smoke test.

## Release scope and safety

This is a local-first infrastructure design and simulation studio. Project topologies, scenario libraries, cost assumptions, drift baselines, simulation history and environment selections are isolated per project or workspace key in browser storage. The workspace JSON backup includes project-keyed topologies and scenarios, active selections, preferences and simulation history.

Terraform plan JSON import is static analysis. The separate experimental Terraform execution page invokes real Terraform through a localhost-only agent and can mutate infrastructure addressed by the active credentials after exact-plan review and explicit approval. Provider and module code executes locally. Simulation charts for CPU, memory, requests and latency are generated samples, not live measurements. There is no account login, shared server-side persistence, live cloud discovery, compliance attestation or team collaboration.

The current agent is local single-user tooling, not a production runner. It has an allowlisted command set, bounded output, workspace locking, exact-plan hashes and explicit apply/destroy approvals, but job metadata remains in memory and the local audit file is not immutable. It does not provide tenant isolation, signed approvals, remote worker isolation, cancellation, durable state backup/restore or a managed credential broker. Never put provider credentials in the browser or Next.js process. Use least-privilege short-lived credentials and disposable infrastructure for first-run testing.
