# API Documentation

> **Status:** Placeholder — populated during **Sprint 9 (Backend Foundation)** and
> onward. The backend (FastAPI) is scaffolded under [`backend/`](../backend) but
> exposes no business endpoints yet. Until then, the frontend renders against
> mock data in [`frontend/src/mocks/`](../frontend/src/mocks).

## Conventions (planned)

- **Base URL:** `http://localhost:8000/api` (configurable via `VITE_API_BASE_URL`).
- **Format:** JSON request/response bodies. `snake_case` on the wire.
- **Versioning:** URL-prefixed — `/api/v1/...`.
- **Auth:** Bearer JWT in the `Authorization` header (Sprint 9+).
- **Errors:** RFC 9457 (`application/problem+json`) style error envelopes.

## Interactive reference

Once the backend is running, FastAPI serves live, auto-generated docs:

| Reference | URL |
|---|---|
| Swagger UI | `http://localhost:8000/docs` |
| ReDoc | `http://localhost:8000/redoc` |
| OpenAPI schema | `http://localhost:8000/openapi.json` |

## Configuration

The API is fully configuration-driven — prefixes, CORS, security, and feature
flags all come from centralized settings. See
[CONFIGURATION_GUIDE.md](./CONFIGURATION_GUIDE.md) and
[ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md).

## Contract source of truth

Shared request/response contracts live in [`shared/`](../shared) so the frontend
and backend can align on a single schema definition. Endpoint-by-endpoint
documentation will be filled in here as routers land in
[`backend/app/api/`](../backend/app/api).
