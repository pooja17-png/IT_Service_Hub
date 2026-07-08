# Configuration Guide

How configuration works in IT Service Hub, and the rules every feature must
follow. The goal: **deploy to any environment (Local → QA → Staging → UAT →
Production) by changing configuration only — never application code.**

- Full variable reference: [ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md)
- Per-environment deployment steps: [DEPLOYMENT_CONFIGURATION.md](./DEPLOYMENT_CONFIGURATION.md)

---

## Principles

1. **Config, not code.** Environment differences live in env files / environment
   variables, never in `if environment == ...` branches in business logic.
2. **Single source of truth.** All configuration is read once, validated, and
   exposed through one service per side:
   - Frontend: `frontend/src/config` → `import { config } from '@/config'`
   - Backend: `backend/app/core/config.py` → `from app.core.config import settings`
3. **No magic strings, URLs, secrets, or paths at call sites.** Everything is a
   named, typed config value.
4. **Secrets never in source.** The frontend ships to browsers, so it holds
   **no** secrets at all. Backend secrets come from the environment / a secret
   manager at deploy time, never from committed files.
5. **Fail fast.** Invalid or missing required configuration raises a clear error
   at startup, not mid-request.

---

## Environments

`local` · `development` · `qa` · `staging` · `uat` · `production`

Anything other than `local` is treated as **deployed**, which enables stricter
validation (real JWT secret required, debug off, secure cookies, non-empty
CORS, etc.).

---

## Frontend configuration

### Files (`frontend/`)

Vite loads env files by *mode*, in increasing precedence:

```
.env  <  .env.[mode]  <  .env.local  <  .env.[mode].local
```

| File | Committed? | Purpose |
|---|---|---|
| `.env.example` | ✅ | Template documenting every `VITE_` variable. |
| `.env.development` | ✅ | Non-secret defaults for `npm run dev`. |
| `.env.staging` | ✅ | Non-secret defaults for `--mode staging` builds. |
| `.env.production` | ✅ | Non-secret defaults for `npm run build`. |
| `.env.local` | ❌ (git-ignored) | Developer-specific local overrides. |

Only `VITE_`-prefixed variables are bundled — **treat them all as public.**

### The config service (`frontend/src/config/`)

| Module | Responsibility |
|---|---|
| `env.ts` | The **only** file that reads `import.meta.env`; validates via Zod (fail-fast). |
| `app.config.ts` | Static product metadata (name, version, storage keys). |
| `api.config.ts` | All URLs — API base, versioned base, auth, upload, WebSocket, health, version, future services. |
| `features.config.ts` | Feature flags + `isFeatureEnabled()`. |
| `ai.config.ts` | Active AI provider (UI-facing label only — no credentials). |
| `index.ts` | Assembles and exports the single `config` object. |

**Usage**

```ts
import { config } from '@/config';

fetch(config.api.endpoint('tickets'));      // never hardcode the URL
if (config.features.ai) { /* ... */ }        // never read import.meta.env
if (config.isProduction) { /* ... */ }
```

**Rule:** no React component, hook, or service reads `import.meta.env`. Add new
config to the appropriate module and consume it via `config`.

---

## Backend configuration

### Files (`backend/`)

| File | Committed? | Purpose |
|---|---|---|
| `.env.example` | ✅ | Template documenting every variable. |
| `.env.development` | ✅ | Non-secret defaults; secrets as `${VAR}` placeholders. |
| `.env.staging` | ✅ | Non-secret defaults; secrets as `${VAR}` placeholders. |
| `.env.production` | ✅ | Non-secret defaults; secrets as `${VAR}` placeholders. |
| `.env.local` | ❌ (git-ignored) | Local dev values (dev-only, non-real secrets). |
| `.env` | ❌ (git-ignored) | The active resolved env file (may hold real values). |

**Env file selection** (`app/core/settings/base.py`): the value of
`APP_ENVIRONMENT` picks `.env.<environment>`, layered with `.env.local` then
`.env` (increasing precedence); the real process environment always wins. Set
`ENV_FILE` to point at one specific file explicitly.

### The Settings module (`backend/app/core/settings/`)

A single validated `Settings` object composed of focused nested groups. Nested
values use the `GROUP__FIELD` convention:

```
DATABASE__URL           -> settings.database.url
SECURITY__CORS_ORIGINS  -> settings.security.cors_origins
AI__PROVIDER            -> settings.ai.provider
```

| Group | Covers |
|---|---|
| `api` | Prefixes, public base URL, WS URL, health/version/OpenAPI URLs. |
| `security` | JWT + refresh expiry, password policy, CORS, rate limiting, session timeout, cookies, security headers. |
| `database` | Primary / test / read-replica / backup DSNs, pool sizing. |
| `ai` | Active provider + per-provider credentials (Gemini, OpenAI, Azure OpenAI, Claude, Ollama). |
| `storage` | Active backend + settings (Local, Network, Azure Blob, AWS S3, GCS). |
| `email` | Active backend + settings (SMTP, Microsoft 365, Console). |
| `features` | Feature flags. |
| `logging` | Level, format (console/JSON), optional file sink. |

**Usage**

```python
from app.core.config import settings

if settings.features.enable_ai:
    provider = settings.ai.provider           # enum, never a magic string
db_url = settings.database.url                 # never hardcode credentials
```

**Rule:** never read `os.environ` directly, never hardcode URLs/secrets/paths,
and never duplicate config — add a field to the right group in `groups.py`.

### Switching providers (no code changes)

- **AI provider:** set `AI__PROVIDER` (`gemini|openai|azure-openai|claude|ollama`)
  and that provider's credentials.
- **Storage:** set `STORAGE__PROVIDER` (`local|network|azure-blob|aws-s3|gcs`)
  and its settings.
- **Email:** set `EMAIL__PROVIDER` (`smtp|microsoft365|console`) and its settings.

### Startup validation (fail-fast)

`get_settings()` constructs the settings (per-field validation) then runs
`validate_runtime()` (cross-field checks). Misconfiguration raises one
aggregated, actionable error. Examples enforced in deployed environments:

- Real `SECURITY__JWT_SECRET_KEY` required (not the placeholder).
- `APP_DEBUG` must be `false`; `SECURITY__COOKIE_SECURE` must be `true`.
- `SECURITY__CORS_ORIGINS` must be non-empty.
- If `FEATURES__ENABLE_AI` is on, the active AI provider must have credentials.
- The active storage / email backend must be fully configured.

### Logging

`settings.logging` drives level, format (`console` locally, `json` when
deployed), and an optional rotating file sink — all config, no code changes.

---

## Code quality checklist (enforced by convention)

- [ ] No `import.meta.env` outside `frontend/src/config/env.ts`.
- [ ] No `os.environ` / `os.getenv` outside `backend/app/core/settings/`.
- [ ] No hardcoded URLs, secrets, file paths, or magic strings at call sites.
- [ ] No environment-specific branches in business logic.
- [ ] New settings added to a config module/group, consumed via the service.
