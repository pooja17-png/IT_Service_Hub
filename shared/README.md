# Shared

Cross-cutting definitions shared between the **frontend** and **backend** so both
sides agree on a single source of truth.

> **Status:** Placeholder — populated as the API contract solidifies (Sprint 9+).

## Intended contents

- **API contracts** — request/response shapes for each endpoint.
- **Constants / enums** — status codes, role names, feature flags used on both sides.
- **Schemas** — a shared schema definition (e.g. JSON Schema / OpenAPI fragments)
  from which typed frontend clients and backend validators can be generated.

## Layout (proposed)

```
shared/
├── contracts/   # API request/response contracts
├── constants/   # Enums and shared constant values
└── schemas/     # Schema definitions (source of truth)
```

Keep this directory framework-agnostic where possible so both a TypeScript
frontend and a Python backend can consume it.
