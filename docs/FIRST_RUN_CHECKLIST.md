# First-run and release checklist

## Try InfraSim locally

1. Install Node.js 22.12+ and npm 10+.
2. Run `npm install`.
3. Start with `npm run dev` and open `http://localhost:3000`.
4. Create or select a project and choose an environment from the global workspace header.
5. Open the topology editor, add resources, connect them, and save the model in browser storage.
6. Run a baseline simulation and inspect the findings and event timeline.
7. Create a failure scenario and run it against the selected topology.
8. Open Insights to review real recorded-run totals and download a text evidence report.
9. Use Settings to export a JSON workspace backup before resetting local data.
10. Explore Network Explorer, Policy Lab, and Subnet Planner.
11. Import a compatible Terraform plan JSON file and review the resource mapping before importing.

## Automated quality checks

```bash
npm run lint -- --max-warnings=0
npm run typecheck
npm run test
npm run build
docker build -t infrasim:local .
docker run --rm -p 3000:3000 infrasim:local
```

GitHub Actions runs production dependency audit, lint, typecheck, unit tests, production build, Docker image build, and an HTTP health smoke test.

## Release scope and safety

This release is a local simulation workspace. Terraform JSON is parsed as data; it is never executed. Local simulation does not mutate real infrastructure. CPU, memory, request and latency charts are deterministic synthetic samples, not observed metrics. Projects and environments are saved locally, but they currently share the same topology model. There is no account login, server-side persistence, live cloud discovery, compliance attestation, or team sharing. Export a workspace JSON backup to keep a copy; the guided restore workflow is still outstanding.

Do not add provider credentials until a read-only connector with credential isolation, scoped authorization, audit logging and an explicit user consent model has shipped.
