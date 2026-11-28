# First-run and release checklist

## Try InfraSim locally

1. Install Node.js 22.12+ and npm 10+.
2. Run `npm install`.
3. Start with `npm run dev` and open `http://localhost:3000`.
4. Use **Getting started** to open the sample topology and explore the model.
5. Run a baseline simulation and inspect the validation findings and event trace.
6. Explore Network Explorer, Policy Lab and Subnet Planner.
7. Open Terraform import, upload a compatible Terraform plan JSON file and review the mapping before importing.
8. Export the topology and verify an import round trip.

## Automated release checks

```bash
npm run lint -- --max-warnings=0
npm run typecheck
npm run test
npm run build
docker build -t infrasim:local .
docker run --rm -p 3000:3000 infrasim:local
```

GitHub Actions runs production dependency audit, lint, typecheck, unit tests, production build, Docker image build and an HTTP health smoke test.

## Scope and safety

The current app is a local simulation workspace. Terraform JSON is parsed as data; it is never executed. Local simulation does not mutate real infrastructure. Projects, topology, policy profiles and run history are browser-local, not backed up or synchronised across devices. Do not add cloud credentials until a read-only connector with tenant isolation, credential isolation and audit logging has shipped.
