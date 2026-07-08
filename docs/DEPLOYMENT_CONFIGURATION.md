# Deployment Configuration Guide

How to configure each environment at deploy time. The application code is
identical across environments — **only configuration changes**.

See also: [CONFIGURATION_GUIDE.md](./CONFIGURATION_GUIDE.md),
[ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md), and
[DEPLOYMENT.md](./DEPLOYMENT.md) (topology/containers).

---

## Golden rules for deployment teams

1. **Never edit application source to change an environment.** Change env
   variables / config files only.
2. **Inject secrets at deploy time** from a secret manager (Azure Key Vault,
   AWS Secrets Manager, GCP Secret Manager, Kubernetes Secrets, …). The
   committed `.env.<environment>` files carry only non-secret defaults and use
   `${VAR}` placeholders for secrets.
3. **Process environment wins.** Real environment variables override values from
   any `.env` file, so the secret manager's injected values take precedence.
4. **Startup validation is your safety net.** If required config is missing or
   unsafe for the target environment, the backend refuses to start with a clear,
   aggregated error. Read it — it lists exactly what to fix.

---

## Precedence recap

- **Frontend (build-time):** `.env` < `.env.[mode]` < `.env.local` <
  `.env.[mode].local`. Values are baked into the static bundle at build time, so
  build once per environment (or per target).
- **Backend (run-time):** `.env.<APP_ENVIRONMENT>` < `.env.local` < `.env` <
  **real process environment**. Values are read at process start.

---

## Per-environment configuration

For each environment set the variables from
[ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md). Key differences:

| Concern | Local | QA / Dev | Staging / UAT | Production |
|---|---|---|---|---|
| `APP_ENVIRONMENT` | `local` | `qa` / `development` | `staging` / `uat` | `production` |
| `APP_DEBUG` | `true` | `true`/`false` | `false` | `false` |
| JWT secret | dev placeholder | injected | injected | injected |
| `COOKIE_SECURE` | `false` | `true` | `true` | `true` |
| Cookie `SameSite` | `lax` | `lax` | `lax` | `strict` |
| DB | local Postgres | QA DB | staging DB (+replica) | prod DB (+replica, +backup) |
| Storage | `local` | cloud bucket | cloud bucket | cloud bucket |
| Email | `console` | `smtp` | `microsoft365` | `microsoft365` |
| AI provider | `ollama` (local) | any | any | any |
| Log format | `console` | `json` | `json` | `json` |
| Rate limiting | on | on | on | on (tighter) |

> The tables above are defaults/conventions; the committed `.env.<env>` files
> encode them. Adjust per your infrastructure.

---

## Frontend deployment

```bash
cd frontend
npm ci

# Build per environment (mode selects .env.[mode]):
npm run build                       # production
npm run build -- --mode staging     # staging
```

- Provide production/staging values via the committed `.env.production` /
  `.env.staging`, or override at build time by exporting `VITE_*` variables in
  the CI environment (they take precedence).
- Deploy the resulting `frontend/dist/` to your static host / CDN / nginx (see
  [DEPLOYMENT.md](./DEPLOYMENT.md)).
- **Reminder:** every `VITE_*` value is public. No secrets, ever.

---

## Backend deployment

### Option A — inject via process environment (recommended)

Set `APP_ENVIRONMENT` and all secret variables in the runtime environment
(container env, Kubernetes Secret, systemd unit). The matching committed
`.env.<environment>` supplies non-secret defaults; injected env wins.

```bash
export APP_ENVIRONMENT=production
export SECURITY__JWT_SECRET_KEY="$(vault read -field=value secret/ish/jwt)"
export DATABASE__URL="$(vault read -field=dsn secret/ish/db)"
export AI__CLAUDE_API_KEY="$(vault read -field=key secret/ish/claude)"
# ... remaining secrets ...

uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Option B — render a single env file

Render a complete `.env` (resolving `${VAR}` placeholders) with your secret
tooling and point the app at it:

```bash
export ENV_FILE=/etc/ish/backend.env
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Verify a configuration before serving traffic

Startup runs full validation. To validate without serving:

```bash
APP_ENVIRONMENT=production python -c "from app.core.config import settings; print('config OK:', settings.environment.value)"
```

A misconfiguration prints an aggregated error, e.g.:

```
RuntimeError: Invalid application configuration for environment 'production':
  - SECURITY__JWT_SECRET_KEY must be set to a strong secret in the 'production' environment.
  - APP_DEBUG must be false in deployed environments.
  - AI is enabled but provider 'claude' is missing its required credentials/configuration (see AI__* settings).
```

---

## Docker / Compose

`docker/docker-compose.yml` reads `backend/.env`. For real deployments, supply
env via your orchestrator's secret mechanism rather than a mounted file. See
[DEPLOYMENT.md](./DEPLOYMENT.md) for the container topology.

---

## Switching infrastructure or providers (no code changes)

| Change | What to set |
|---|---|
| AI provider | `AI__PROVIDER` + that provider's credentials |
| Storage backend | `STORAGE__PROVIDER` + that backend's settings |
| Email backend | `EMAIL__PROVIDER` + that backend's settings |
| Add a read replica | `DATABASE__READ_REPLICA_URL` |
| Add a backup DB | `DATABASE__BACKUP_URL` |
| New microservice URL | add a field to `APISettings` / `apiConfig` and set its env var |
| Toggle a feature | the relevant `FEATURES__ENABLE_*` / `VITE_ENABLE_*` flag |
| Maintenance window | `FEATURES__ENABLE_MAINTENANCE_MODE=true` (+ `VITE_ENABLE_MAINTENANCE_MODE`) |

---

## Multi-region / multi-country notes

- Configuration is fully externalized, so the same artifacts deploy to any
  region; per-region values (DB endpoints, buckets, CORS origins, data-residency
  storage) are supplied per deployment.
- Keep secrets in the region-appropriate secret manager.
- Read replicas / backup DSNs are already first-class config for regional
  scale-out and DR.
