# Contributing to InfraSim

InfraSim is a standalone-first infrastructure modelling and simulation workspace. Keep the application modular, deterministic, and safe by default.

## Project boundaries

- `src/app` contains Next.js route composition, loading states, error boundaries, and API route handlers. Keep page files thin.
- `src/features/<feature>` owns one user-facing capability. Export supported entry points from its `index.ts`.
- `src/components/ui` contains reusable presentation primitives with no business rules.
- `src/components/layout` contains the application shell and navigation.
- `src/lib` contains cross-feature application adapters and utilities.
- `packages/core/src` contains framework-independent domain contracts and deterministic infrastructure logic. It must not import React, Next.js, browser APIs, or feature modules.

## Feature module conventions

Use only the directories a feature needs:

```text
src/features/<feature>/
  components/   # UI used only by this feature
  model/        # state hooks, selectors, view models
  services/     # application orchestration and adapters
  schemas/      # runtime validation for feature inputs
  types/        # feature-local contracts
  index.ts      # public exports
```

Do not create empty directories or move code only to satisfy a template. Keep private implementation files private; avoid importing another feature's internal files when a public export is available.

## Core engineering rules

1. Validate untrusted JSON and API payloads at the boundary with Zod.
2. Keep core algorithms pure and deterministic where possible.
3. Never run Terraform, providers, provisioners, or cloud mutations during static import.
4. Never store cloud credentials in browser storage or expose secrets to client components.
5. Treat imported topology data as untrusted until schema and graph validation pass.
6. Keep AutoDeploy integration optional and behind a versioned connector boundary.
7. Label approximations clearly; do not describe logical graph checks as packet-accurate simulation.

## Local development

Requires Node.js 20.9+ (Node 22 recommended) and npm 10+.

```bash
npm install
npm run dev
```

## Required checks before pushing

```bash
npm run lint -- --max-warnings=0
npm run typecheck
npm run test
npm run build
```

Add or update unit tests for core behaviour changes. For UI workflows, verify loading, empty, success, invalid-input, and error states. Do not claim a check passed unless it was actually run against the commit being reported.
