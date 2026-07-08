# Documentation Index

Start with the **[Developer Guide](DEVELOPER_GUIDE.md)** — it is the single entry point for
anyone joining the project (what it is, how it's laid out, how to run it, and where every
detailed guide lives).

## Onboarding & reference

| Doc | Read it for |
|---|---|
| **[DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md)** | The whole project in one place — architecture, setup, request flow, module map. **Start here.** |
| [COMMANDS.md](COMMANDS.md) | Every runnable command (setup, migrations, seed, run, test, lint, Docker) |
| [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) | Every backend and frontend environment variable |
| [CONFIGURATION_GUIDE.md](CONFIGURATION_GUIDE.md) | How "config, not code" works on both sides |

## Per-module deep dives (`modules/`)

| Module guide | Covers |
|---|---|
| [modules/BACKEND_CORE.md](modules/BACKEND_CORE.md) | Settings, security (JWT/refresh/passwords), middleware, error envelope, logging, observability, rate limiting |
| [modules/BACKEND_API.md](modules/BACKEND_API.md) | Dependency injection, RBAC guards, and the full route inventory |
| [modules/BACKEND_DATA.md](modules/BACKEND_DATA.md) | Database plumbing, ORM models (every table), repositories, Pydantic schemas |
| [modules/BACKEND_SERVICES.md](modules/BACKEND_SERVICES.md) | Business-logic services + the file-storage abstraction |
| [modules/AI_ENGINE.md](modules/AI_ENGINE.md) | The in-process RAG engine end-to-end |
| [modules/FRONTEND.md](modules/FRONTEND.md) | The React SPA: bootstrap, routing, auth, data layer, config, components, pages |
| [modules/DATABASE_AND_MIGRATIONS.md](modules/DATABASE_AND_MIGRATIONS.md) | Schema conventions, the migration chain, every Alembic/seed command |
| [modules/INFRA_AND_OPS.md](modules/INFRA_AND_OPS.md) | Docker, docker-compose, nginx, seed scripts, deployment |

## Product, deployment & process

| Doc | Covers |
|---|---|
| [PRODUCT_ARCHITECTURE_BLUEPRINT.md](PRODUCT_ARCHITECTURE_BLUEPRINT.md) | Product requirements + UX + architecture blueprint (the design authority) |
| [API_DOCUMENTATION.md](API_DOCUMENTATION.md) | API conventions + pointers to Swagger/ReDoc |
| [INTEGRATION.md](INTEGRATION.md) | Full-stack integration walkthrough |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Deployment topology and containers |
| [DEPLOYMENT_CONFIGURATION.md](DEPLOYMENT_CONFIGURATION.md) | Per-environment deployment configuration |
| [RUNNING.md](RUNNING.md) | Running the frontend and viewing each screen |
| [DEMO_RUNBOOK.md](DEMO_RUNBOOK.md) | Running the executive demo |
| [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) | Sprint-by-sprint progress log |
