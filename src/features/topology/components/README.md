# Topology editor module

The editor is composed from focused UI modules:
- `topology-editor-workspace.tsx`: project-aware state orchestration, model derivation, import/export and autosave.
- `topology-canvas.tsx`: React Flow canvas, node/edge rendering and viewport controls.
- `resource-palette.tsx`: resource creation.
- `topology-inspector.tsx`: selected resource editing.
- `architecture-checks.tsx`: model validation feedback.
- `topology-preset-gallery.tsx`: starter architecture templates.

The app route remains a thin composition and domain validation/preset definitions stay outside presentation.
