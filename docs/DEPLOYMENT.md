# Deployment

> **Status:** Placeholder — expanded as the backend and container tooling mature.
> This document describes the intended deployment topology for the monorepo.

## Topology

```
                     ┌─────────────┐
   Internet ───────▶ │    nginx    │  (reverse proxy / static host)
                     └──────┬──────┘
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
      ┌───────────────┐          ┌────────────────┐
      │   frontend    │          │    backend     │
      │  (static SPA) │          │  (FastAPI/ASGI) │
      └───────────────┘          └────────┬───────┘
                                          ▼
                                   ┌──────────────┐
                                   │   database   │
                                   └──────────────┘
```

## Containers

Docker assets live under [`docker/`](../docker):

- `docker/Dockerfile.frontend` — build the Vite app and serve the static bundle.
- `docker/Dockerfile.backend` — run the FastAPI app via an ASGI server.
- `docker/docker-compose.yml` — orchestrate frontend, backend, nginx (and, later, a database).
- `docker/nginx/` — reverse-proxy configuration.

### Local (Docker Compose)

```bash
docker compose -f docker/docker-compose.yml up --build
```

## Frontend build

```bash
cd frontend
npm ci
npm run build      # outputs to frontend/dist
```

The static `dist/` output is served by nginx (or any static host / CDN).

## Backend run (Sprint 9+)

```bash
cd backend
python -m venv .venv
# Windows:  .venv\Scripts\activate    |    Unix: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Environment

- Frontend: `VITE_`-prefixed variables (see [`frontend/.env.example`](../frontend/.env.example)).
- Backend: `.env` at [`backend/.env`](../backend) (see `backend/.env.example`). **Never commit real secrets.**

## Environments

| Env | Notes |
|---|---|
| Development | Local dev servers / Docker Compose. |
| Staging | To be defined. |
| Production | To be defined — reverse proxy + TLS termination at nginx. |
