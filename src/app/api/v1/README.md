# InfraSim API v1

Base path: `/api/v1`

- `POST /topologies/validate` — validates the topology contract and returns structural findings.
- `POST /simulations` — executes the local logical simulation and returns a result with event and metric data.
- `POST /network/reachability` — checks directed reachability between two resources, optionally constrained by protocol.
- `POST /scenarios/run` — runs an enabled deterministic fault scenario against a topology.
- `GET /openapi` — returns the OpenAPI 3.1 document.

All write-like operations are currently stateless computations. They do not persist records, call cloud APIs, or mutate infrastructure. Request bodies are bounded by the Zod topology schema.
