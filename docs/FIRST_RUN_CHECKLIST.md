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
12. Generate a Terraform plan JSON file with `terraform show -json plan.out`. Upload it and review the resource mapping before adding anything to the active project's topology. InfraSim only parses the JSON; it does not run Terraform.
13. Open Insights for the project and export its evidence report.
14. In Settings, export a workspace JSON backup, then restore it into the browser after confirming replacement. Verify multiple project topologies remain separate after restore.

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

Terraform plan JSON import is static analysis: InfraSim does not execute `terraform init`, `validate`, `plan`, `apply` or `destroy`, invoke providers, contact cloud APIs, or mutate infrastructure. Simulation charts for CPU, memory, requests and latency are generated samples, not live measurements. There is no account login, shared server-side persistence, live cloud discovery, compliance attestation or team collaboration.

Real Terraform execution requires a separate local execution agent with an isolated working directory, command allowlist, timeouts, output redaction, backend/state handling and ephemeral credentials. Applying or destroying infrastructure must require explicit human approval tied to the exact reviewed plan. Do not put provider credentials or arbitrary shell execution in the browser or the Next.js request process.
