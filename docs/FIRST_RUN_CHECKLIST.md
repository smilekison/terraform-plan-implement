# First-run and release checklist

## Local first run

- [ ] Install Node.js 22.12+ and npm 10+.
- [ ] Run `npm install`.
- [ ] Run `npm run dev` and open `http://localhost:3000`.
- [ ] Inspect the sample topology and its resources.
- [ ] Run a baseline simulation and inspect findings/event replay.
- [ ] Explore Network Explorer, Policy Lab and Subnet Planner.
- [ ] Import a known Terraform plan JSON file and review findings before adding it to the active topology.
- [ ] Export the topology JSON and confirm it can be imported again.

## Automated quality gate

```bash
npm run lint -- --max-warnings=0
npm run typecheck
npm run test
npm run build
docker build -t infrasim:local .
docker run --rm -p 3000:3000 infrasim:local
```

GitHub Actions runs dependency audit, lint, typecheck, unit tests, production build, Docker build and an HTTP health smoke test.

## Deployment safety

- Use Node.js 22.12+.
- Set `NODE_ENV=production`; do not put secrets in image layers.
- Terminate TLS at a trusted ingress and restrict deployment access.
- Do not configure cloud credentials until the read-only connector and credential-isolation milestones exist.
- Current projects, topology and simulation history are browser-local; do not promise server backups or collaboration.
