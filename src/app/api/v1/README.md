# InfraSim API v1

Base path: `/api/v1`

- `POST /topologies/validate` — validates the topology contract and returns structural findings.
- `POST /simulations` — executes the local logical simulation and returns a result with event and metric data.
- `GET /openapi` — returns the OpenAPI 3.1 document.

All write-like operations are currently stateless computations. They do not persist records, call cloud APIs, or mutate infrastructure. Request bodies are bounded by the Zod topology schema.
