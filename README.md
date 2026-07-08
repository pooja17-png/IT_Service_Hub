# IT Service Hub

Enterprise AI-powered IT self-service platform, organized as a **monorepo**.

## Repository structure

```
IT_Service_Hub/
├── frontend/     # React + TypeScript + Vite application (the SPA)
├── backend/      # FastAPI application (Sprint 9 scaffold — see backend/README.md)
├── shared/       # Shared schemas, constants, and API contracts (frontend ↔ backend)
├── docs/         # Architecture blueprint, progress log, API & deployment docs
├── docker/       # Dockerfiles, docker-compose, and nginx config
├── scripts/      # Utility and automation scripts
├── README.md
└── .gitignore
```

## Documentation

**New here? Read [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md) first** — it is the single
entry point (architecture, setup, request flow, and links to every per-module guide). The
[docs/](docs/) folder is indexed in [docs/README.md](docs/README.md).

| Document | Purpose |
|---|---|
| [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md) | **Start here** — the whole project in one place. |
| [docs/COMMANDS.md](docs/COMMANDS.md) | Every runnable command (setup, migrate, seed, run, test, Docker). |
| [docs/modules/](docs/modules/) | Deep-dive guide per module (backend core/api/data/services, AI engine, frontend, database, infra). |
| [docs/PRODUCT_ARCHITECTURE_BLUEPRINT.md](docs/PRODUCT_ARCHITECTURE_BLUEPRINT.md) | Product & technical architecture (design authority). |
| [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) | Every backend & frontend environment variable. |
| [docs/PROJECT_PROGRESS.md](docs/PROJECT_PROGRESS.md) | Sprint-by-sprint progress log. |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Deployment topology and containers. |
| [docs/RUNNING.md](docs/RUNNING.md) | How to run the frontend and view each screen. |

## Getting started

### Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

See [frontend/](frontend) and [docs/RUNNING.md](docs/RUNNING.md) for details.

### Backend (Sprint 9+)

```bash
cd backend
python -m venv .venv
# Windows:  .venv\Scripts\activate    |    Unix: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000   # http://localhost:8000/docs
```

See [backend/README.md](backend/README.md) for details.

### Everything (Docker)

```bash
docker compose -f docker/docker-compose.yml up --build
```

## Status

- **Frontend:** implemented — all portals and pages render against the live backend API.
- **Backend:** implemented — enterprise foundation **plus** the core business modules
  (knowledge, videos, newsletters, alerts, taxonomy, search, engagement, users, analytics,
  audit, file upload) **plus** the in-process AI/RAG engine.
- **shared/:** placeholder for cross-cutting API contracts, formalized as they solidify.

See [docs/PROJECT_PROGRESS.md](docs/PROJECT_PROGRESS.md) for the sprint log.
