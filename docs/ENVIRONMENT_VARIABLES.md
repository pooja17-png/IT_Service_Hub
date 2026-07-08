# Environment Variable Reference

Every environment variable, with **Purpose**, **Example**, **Required**, and
**Default**. See [CONFIGURATION_GUIDE.md](./CONFIGURATION_GUIDE.md) for how these
are loaded and consumed.

- "Required" is **yes** when the app cannot run correctly without it in a
  deployed environment; **no** means a sensible default exists.
- ⚠️ **Secrets** must come from a secret manager / deploy-time environment,
  never from committed files.

---

## Frontend (`frontend/`)

All variables are `VITE_`-prefixed and **shipped to the browser** — never put
secrets here.

### App identity

| Variable | Purpose | Example | Required | Default |
|---|---|---|---|---|
| `VITE_APP_NAME` | App name in UI/title | `IT Service Hub` | no | `IT Service Hub` |
| `VITE_APP_ENV` | Environment name | `production` | yes | `development` |
| `VITE_APP_VERSION` | Version string for UI/diagnostics | `1.0.0` | no | `0.0.0-dev` |

### API

| Variable | Purpose | Example | Required | Default |
|---|---|---|---|---|
| `VITE_API_BASE_URL` | Backend REST API base URL | `https://api.example.com/api` | yes | `http://localhost:8000/api` |
| `VITE_API_VERSION` | API version segment | `v1` | no | `v1` |
| `VITE_API_TIMEOUT_MS` | Request timeout (ms) | `30000` | no | `30000` |
| `VITE_AUTH_BASE_URL` | Auth endpoints base (if separate host) | `https://auth.example.com` | no | derived from API base |
| `VITE_UPLOAD_BASE_URL` | Upload endpoints base (if separate host) | `https://uploads.example.com` | no | derived from API base |
| `VITE_WS_BASE_URL` | WebSocket base URL | `wss://api.example.com/ws` | no | `ws://localhost:8000/ws` |

### Feature flags (`true`/`false`)

| Variable | Purpose | Default |
|---|---|---|
| `VITE_ENABLE_MOCK_DATA` | Use local mock data instead of live API | `true` |
| `VITE_ENABLE_AI` | AI Assistant module | `true` |
| `VITE_ENABLE_ANALYTICS` | Analytics dashboards / client analytics | `true` |
| `VITE_ENABLE_NOTIFICATIONS` | In-app notifications | `true` |
| `VITE_ENABLE_FEEDBACK` | Feedback flows | `true` |
| `VITE_ENABLE_VIDEO_UPLOAD` | Training video upload | `true` |
| `VITE_ENABLE_NEWSLETTER` | Newsletter module | `true` |
| `VITE_ENABLE_MAINTENANCE_MODE` | Maintenance screen / app gate | `false` |
| `VITE_ENABLE_DEBUG_MODE` | Verbose client logging / debug affordances | `false` |

### AI / Observability

| Variable | Purpose | Example | Required | Default |
|---|---|---|---|---|
| `VITE_AI_PROVIDER` | Active provider label (UI only) | `claude` | no | `claude` |
| `VITE_OBSERVABILITY_DSN` | Public client error-reporting DSN | `https://…@sentry.io/…` | no | `` |

---

## Backend (`backend/`)

Nested settings use `GROUP__FIELD`. ⚠️ = secret.

### Application

| Variable | Purpose | Example | Required | Default |
|---|---|---|---|---|
| `APP_ENVIRONMENT` | Environment (selects `.env.<env>`) | `production` | yes | `local` |
| `APP_PROJECT_NAME` | Service name | `IT Service Hub API` | no | `IT Service Hub API` |
| `APP_VERSION` | Service version | `1.0.0` | no | `0.1.0` |
| `APP_DEBUG` | Debug mode (must be false in prod) | `false` | no | `false` |

### API

| Variable | Purpose | Example | Required | Default |
|---|---|---|---|---|
| `API__V1_PREFIX` | Versioned API prefix | `/api/v1` | no | `/api/v1` |
| `API__PUBLIC_BASE_URL` | Public API base (absolute links) | `https://api.example.com` | no | `http://localhost:8000` |
| `API__WS_BASE_URL` | WebSocket public base | `wss://api.example.com/ws` | no | `ws://localhost:8000/ws` |

### Security

| Variable | Purpose | Example | Required | Default |
|---|---|---|---|---|
| `SECURITY__JWT_SECRET_KEY` ⚠️ | JWT signing secret | `<64 hex chars>` | yes (deployed) | `change-me` |
| `SECURITY__JWT_ALGORITHM` | JWT algorithm | `HS256` | no | `HS256` |
| `SECURITY__ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime | `15` | no | `30` |
| `SECURITY__REFRESH_TOKEN_EXPIRE_MINUTES` | Refresh token lifetime | `10080` | no | `10080` |
| `SECURITY__SESSION_TIMEOUT_MINUTES` | Idle session timeout | `30` | no | `60` |
| `SECURITY__CORS_ORIGINS` | Allowed origins (CSV) | `https://app.example.com` | yes | `http://localhost:5173` |
| `SECURITY__CORS_ALLOW_CREDENTIALS` | Allow cookies on CORS | `true` | no | `true` |
| `SECURITY__RATE_LIMIT_ENABLED` | Enable rate limiting | `true` | no | `true` |
| `SECURITY__RATE_LIMIT_PER_MINUTE` | Requests/min per client | `60` | no | `100` |
| `SECURITY__PASSWORD_MIN_LENGTH` | Min password length | `12` | no | `12` |
| `SECURITY__PASSWORD_REQUIRE_UPPERCASE` | Require uppercase | `true` | no | `true` |
| `SECURITY__PASSWORD_REQUIRE_NUMBER` | Require digit | `true` | no | `true` |
| `SECURITY__PASSWORD_REQUIRE_SYMBOL` | Require symbol | `true` | no | `true` |
| `SECURITY__COOKIE_SECURE` | Secure (HTTPS-only) cookies | `true` | yes (deployed) | `false` |
| `SECURITY__COOKIE_SAMESITE` | SameSite policy (`lax\|strict\|none`) | `strict` | no | `lax` |
| `SECURITY__COOKIE_DOMAIN` | Cookie domain scope | `.example.com` | no | `` |
| `SECURITY__SECURITY_HEADERS_ENABLED` | Emit hardening headers | `true` | no | `true` |

### Database

| Variable | Purpose | Example | Required | Default |
|---|---|---|---|---|
| `DATABASE__URL` ⚠️ | Primary DSN | `postgresql+asyncpg://u:p@host:5432/db` | yes | local Postgres DSN |
| `DATABASE__TEST_URL` ⚠️ | Test DB DSN | `…/it_service_hub_test` | no | `` |
| `DATABASE__READ_REPLICA_URL` ⚠️ | Read-replica DSN | `…@replica:5432/db` | no | `` (falls back to primary) |
| `DATABASE__BACKUP_URL` ⚠️ | Backup DB DSN | `…@backup:5432/db` | no | `` |
| `DATABASE__POOL_SIZE` | Connection pool size | `20` | no | `5` |
| `DATABASE__MAX_OVERFLOW` | Max overflow connections | `20` | no | `10` |
| `DATABASE__ECHO` | Log all SQL (dev only) | `false` | no | `false` |

### AI providers

| Variable | Purpose | Required | Default |
|---|---|---|---|
| `AI__PROVIDER` | Active provider (`gemini\|openai\|azure-openai\|claude\|ollama`) | yes | `claude` |
| `AI__TIMEOUT_SECONDS` | AI request timeout | no | `60` |
| `AI__GEMINI_API_KEY` ⚠️ | Gemini key | if active | `` |
| `AI__GEMINI_MODEL` | Gemini model | no | `gemini-1.5-pro` |
| `AI__OPENAI_API_KEY` ⚠️ | OpenAI key | if active | `` |
| `AI__OPENAI_MODEL` | OpenAI model | no | `gpt-4o` |
| `AI__AZURE_OPENAI_API_KEY` ⚠️ | Azure OpenAI key | if active | `` |
| `AI__AZURE_OPENAI_ENDPOINT` | Azure endpoint | if active | `` |
| `AI__AZURE_OPENAI_DEPLOYMENT` | Azure deployment | if active | `` |
| `AI__AZURE_OPENAI_API_VERSION` | Azure API version | no | `2024-06-01` |
| `AI__CLAUDE_API_KEY` ⚠️ | Claude key | if active | `` |
| `AI__CLAUDE_MODEL` | Claude model | no | `claude-sonnet-5` |
| `AI__OLLAMA_BASE_URL` | Ollama base URL | if active | `http://localhost:11434` |
| `AI__OLLAMA_MODEL` | Ollama model | no | `llama3` |

### File storage

| Variable | Purpose | Required | Default |
|---|---|---|---|
| `STORAGE__PROVIDER` | Backend (`local\|network\|azure-blob\|aws-s3\|gcs`) | yes | `local` |
| `STORAGE__LOCAL_PATH` | Local storage dir | if `local` | `./var/storage` |
| `STORAGE__NETWORK_PATH` | Network mount path | if `network` | `` |
| `STORAGE__AZURE_CONNECTION_STRING` ⚠️ | Azure Blob connection string | if `azure-blob` | `` |
| `STORAGE__AZURE_CONTAINER` | Azure container | if `azure-blob` | `` |
| `STORAGE__S3_BUCKET` | S3 bucket | if `aws-s3` | `` |
| `STORAGE__S3_REGION` | S3 region | if `aws-s3` | `` |
| `STORAGE__S3_ACCESS_KEY_ID` ⚠️ | S3 access key | if `aws-s3`* | `` |
| `STORAGE__S3_SECRET_ACCESS_KEY` ⚠️ | S3 secret key | if `aws-s3`* | `` |
| `STORAGE__GCS_BUCKET` | GCS bucket | if `gcs` | `` |
| `STORAGE__GCS_CREDENTIALS_JSON` ⚠️ | GCS credentials JSON | if `gcs`* | `` |

\* Prefer instance/workload identity (IAM roles) over static keys where available.

### Email

| Variable | Purpose | Required | Default |
|---|---|---|---|
| `EMAIL__PROVIDER` | Backend (`smtp\|microsoft365\|console`) | yes | `console` |
| `EMAIL__FROM_ADDRESS` | Default From address | no | `no-reply@itservicehub.example.com` |
| `EMAIL__FROM_NAME` | Default From name | no | `IT Service Hub` |
| `EMAIL__SMTP_HOST` | SMTP host | if `smtp` | `` |
| `EMAIL__SMTP_PORT` | SMTP port | no | `587` |
| `EMAIL__SMTP_USERNAME` ⚠️ | SMTP username | if `smtp` | `` |
| `EMAIL__SMTP_PASSWORD` ⚠️ | SMTP password | if `smtp` | `` |
| `EMAIL__SMTP_USE_TLS` | Use STARTTLS | no | `true` |
| `EMAIL__M365_TENANT_ID` | M365 tenant id | if `microsoft365` | `` |
| `EMAIL__M365_CLIENT_ID` | M365 client id | if `microsoft365` | `` |
| `EMAIL__M365_CLIENT_SECRET` ⚠️ | M365 client secret | if `microsoft365` | `` |

### Feature flags (`true`/`false`)

| Variable | Purpose | Default |
|---|---|---|
| `FEATURES__ENABLE_AI` | AI features | `true` |
| `FEATURES__ENABLE_ANALYTICS` | Analytics | `true` |
| `FEATURES__ENABLE_NOTIFICATIONS` | Notifications | `true` |
| `FEATURES__ENABLE_FEEDBACK` | Feedback | `true` |
| `FEATURES__ENABLE_VIDEO_UPLOAD` | Video upload | `true` |
| `FEATURES__ENABLE_NEWSLETTER` | Newsletter | `true` |
| `FEATURES__ENABLE_MAINTENANCE_MODE` | Maintenance mode (503 non-health) | `false` |
| `FEATURES__ENABLE_DEBUG_MODE` | Debug affordances | `false` |

### Logging

| Variable | Purpose | Example | Required | Default |
|---|---|---|---|---|
| `LOGGING__LEVEL` | Level (`DEBUG\|INFO\|WARNING\|ERROR\|CRITICAL`) | `INFO` | no | `INFO` |
| `LOGGING__FORMAT` | Format (`console\|json`) | `json` | no | `console` |
| `LOGGING__FILE_ENABLED` | Also log to a file | `false` | no | `false` |
| `LOGGING__FILE_PATH` | Log file path | `./var/logs/app.log` | no | `./var/logs/app.log` |

### Meta

| Variable | Purpose | Example | Required | Default |
|---|---|---|---|---|
| `ENV_FILE` | Override which env file is loaded | `/etc/ish/backend.env` | no | derived from `APP_ENVIRONMENT` |
