# Feature module conventions

InfraSim is a modular monolith. Organise the application around product capabilities (vertical slices), not technical dumping grounds.

## Dependency direction

1. `src/app/**` owns URLs, metadata, loading/error boundaries and HTTP request/response wiring.
2. A route imports a feature's public entry point.
3. `src/features/<capability>/**` owns feature UI, state, forms, view models and orchestration.
4. `src/components/ui/**` owns shared presentation primitives.
5. `src/lib/**` owns app-wide browser adapters and utilities.
6. `packages/core/**` owns framework-independent domain contracts and deterministic business rules.

## Recommended feature layout

```text
src/features/<feature>/
  components/       # Feature-only React components
  model/            # State hooks, selectors and view models
  services/         # Application orchestration and adapters
  schemas/          # Runtime validation at feature boundaries
  types/            # Feature contracts
  index.ts          # Explicit public exports
```

Create directories only when they contain real files. Small features may keep a few files at their root until internal grouping is justified.

## Engineering rules

- Keep route files thin; never implement a complete page inside a route.
- Keep React, Next.js, browser APIs and provider SDKs out of `packages/core`.
- Import core functionality through `@core/*`; import application modules through `@/*`.
- Prefer named exports and explicit feature public APIs.
- Validate JSON, URL parameters, local storage and imported files at trust boundaries.
- Give user actions visible pending, success, empty and error states.
- Version persisted browser keys. Add a migration when changing a stored contract.
- Label synthetic metrics and local simulations as synthetic/local.
- Put non-trivial domain rules in core and cover them with focused unit tests.
- Every route should have appropriate loading, error and not-found experiences.
