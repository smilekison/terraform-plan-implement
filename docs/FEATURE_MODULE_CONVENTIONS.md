# Feature module conventions

InfraSim is a modular monolith organised around product capabilities (vertical slices).

## Dependency direction

1. `src/app/**` owns URLs, route metadata and route boundaries.
2. `src/features/<capability>/**` owns capability UI, forms, state, view models and orchestration.
3. `src/components/ui/**` owns reusable presentation primitives; `src/components/layout/**` owns the shared application shell.
4. `src/lib/**` owns browser adapters and application utilities.
5. `packages/core/**` owns framework-independent contracts, schemas and deterministic business rules.

## Suggested feature layout

```text
src/features/<feature>/
  components/       # Feature-only UI
  model/            # State hooks and selectors
  services/         # App orchestration and adapters
  schemas/          # Boundary validation
  types/            # Feature contracts
  index.ts          # Public exports
```

Only introduce directories that contain real modules. Small features may stay flat until their size warrants grouping.

## Required practices

- Route files remain thin and compose feature exports.
- Keep React, Next.js, browser APIs and provider SDKs out of `packages/core`.
- Validate JSON, URL parameters, local storage and imported files at trust boundaries.
- Prefer named exports and public feature entry points.
- Provide visible loading, empty, success and error states for user actions.
- Version persisted browser keys; use explicit migrations when data contracts change.
- Mark simulated values and sample content as local/synthetic rather than production telemetry.
- Non-trivial domain rules belong in core and need focused tests.
- Avoid circular imports between feature modules.
