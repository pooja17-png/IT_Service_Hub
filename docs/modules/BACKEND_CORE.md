# Backend Module: Core (`app/core/`)

The cross-cutting foundation every other backend module depends on: configuration,
security primitives, the middleware stack, the global error envelope, logging,
observability, and rate limiting. Nothing here contains business logic — it is the
platform the business modules run on.

**Directory**

```
app/core/
├── config.py                 # stable settings import surface
├── settings/                 # centralized, validated configuration
│   ├── base.py               #   Settings composition root + fail-fast validation
│   ├── groups.py             #   one BaseModel per concern (api, security, database, …)
│   └── enums.py              #   closed enum sets (Environment, AIProvider, …)
├── security/                 # auth primitives
│   ├── password.py           #   bcrypt hashing + password policy
│   └── tokens.py             #   JWT access tokens + opaque refresh tokens
├── errors.py                 # typed application exception hierarchy
├── exception_handlers.py     # global handlers → canonical error envelope
├── middleware.py             # the HTTP middleware stack
├── rate_limit.py             # pluggable rate limiter (in-memory default)
├── logging.py                # console/JSON logging + request-id enrichment
├── request_context.py        # per-request ContextVars (request id, IP, UA)
├── metrics_bridge.py         # cycle-free metric emission helpers
└── observability/            # metrics, error monitoring, input sanitization
```

---

## 1. Configuration

### `config.py` — the one import surface

Everything reads configuration from a single cached, validated singleton:

```python
from app.core.config import settings
```

`config.py` also re-exports `get_settings`, `Settings`, and the enums. **Contract:** never
read `os.environ` directly, never hardcode URLs/secrets/paths — add config to a group in
`settings/groups.py`.

### `settings/base.py` — composition root

`Settings(BaseSettings)` (pydantic-settings) composes one nested model per concern and
loads them from the environment.

- **Env nesting:** nested settings use a **double-underscore** delimiter —
  `DATABASE__URL` → `settings.database.url`, `SECURITY__CORS_ORIGINS` →
  `settings.security.cors_origins`.
- **Top-level fields** (prefix `APP_`): `APP_ENVIRONMENT`, `APP_PROJECT_NAME`,
  `APP_VERSION`, `APP_DEBUG`.
- **Env-file precedence** (lowest → highest): `.env.<environment>` < `.env.local` <
  `.env` < real process environment. `<environment>` comes from `APP_ENVIRONMENT`
  (default `local`). Set `ENV_FILE` to override the file explicitly.
- `get_settings()` is `@lru_cache(maxsize=1)` — constructed once at import, **fail-fast**.

### Fail-fast validation (`validate_runtime()`)

On startup, cross-field checks run and **all problems are aggregated into one error**.
When the environment is *deployed* (anything but `local`):

- `SECURITY__JWT_SECRET_KEY` must not be empty or a known placeholder
  (`change-me`, `change-me-in-every-environment`).
- `APP_DEBUG` must be `false`.
- `SECURITY__COOKIE_SECURE` should be `true`.
- `SECURITY__CORS_ORIGINS` must not be empty.
- If AI is enabled, the active AI provider must have credentials.
- The active storage and email providers must have their required fields.

This is why a misconfigured production deploy **refuses to boot** instead of failing later.

### `settings/enums.py` — closed choice sets

| Enum | Values |
|---|---|
| `Environment` | `local`, `development`, `qa`, `staging`, `uat`, `production` (`.is_deployed` = not local) |
| `AIProvider` | `gemini`, `openai`, `azure-openai`, `claude`, `ollama` |
| `StorageProvider` | `local`, `network`, `azure-blob`, `aws-s3`, `gcs` |
| `EmailProvider` | `smtp`, `microsoft365`, `console` |
| `LogFormat` | `console`, `json` |
| `CookieSameSite` | `lax`, `strict`, `none` |

### `settings/groups.py` — the config groups

Every setting lives in one of these groups. Env var = `GROUP__FIELD`.

| Group (`settings.x`) | Prefix | Key fields (default) |
|---|---|---|
| `api` | `API__` | `v1_prefix` (`/api/v1`), `public_base_url`, `ws_base_url`. Computed: `openapi_url`, `health_url`, `version_url` |
| `security` | `SECURITY__` | `jwt_secret_key`, `jwt_algorithm` (HS256), `jwt_issuer`, `jwt_audience`, `access_token_expire_minutes` (30), `refresh_token_expire_minutes` (10080 = 7d), `session_timeout_minutes` (60), `bcrypt_rounds` (12), `cors_origins`, `cors_allow_credentials` (true), `rate_limit_enabled` (true), `rate_limit_per_minute` (100), password policy (`password_min_length` 12, require uppercase/number/symbol), cookies (`cookie_secure`, `cookie_samesite`, `cookie_domain`), hardening (`security_headers_enabled`, `content_security_policy`, `permissions_policy`, `hsts_enabled`) |
| `database` | `DATABASE__` | `url`, `test_url`, `read_replica_url`, `backup_url`, `pool_size` (5), `max_overflow` (10), `echo` (false). `effective_read_url` prefers the replica |
| `ai` | `AI__` | `provider`, `timeout_seconds` (60), `temperature` (0.1), `max_output_tokens` (1024); per-provider keys/models; `embedding_model` (`all-MiniLM-L6-v2`), `embedding_dimension` (384); `chunk_size` (800), `chunk_overlap` (120); `retrieval_top_k` (6), `retrieval_min_score` (0.25), `min_confidence` (0.35), `memory_window` (6). See [AI_ENGINE.md](../modules/AI_ENGINE.md) |
| `storage` | `STORAGE__` | `provider` (local), `local_path` (`./var/storage`), `network_path`, and cloud creds (azure/s3/gcs) |
| `email` | `EMAIL__` | `provider` (console), `from_address`, `from_name`, SMTP fields, M365 fields |
| `features` | `FEATURES__` | `enable_ai`, `enable_analytics`, `enable_notifications`, `enable_feedback`, `enable_video_upload`, `enable_newsletter`, `enable_maintenance_mode`, `enable_debug_mode` (all bool) |
| `observability` | `OBSERVABILITY__` | `metrics_enabled` (true), `metrics_prometheus_format` (true), `performance_monitoring_enabled` (true), `slow_request_ms` (1000), `error_monitoring_enabled` (true), `error_monitoring_dsn`, `error_sample_rate` (1.0), `input_sanitization_enabled` (true), `max_request_body_bytes` (5 MiB) |
| `logging` | `LOGGING__` | `level` (INFO), `format` (console/json), `file_enabled` (false), `file_path` |

> The complete field-by-field table with descriptions is in
> [ENVIRONMENT_VARIABLES.md](../ENVIRONMENT_VARIABLES.md) and the annotated
> `backend/.env.example`.

**Adding a setting:** add the field to the appropriate group in `groups.py`, give it a
default, document it in `.env.example`. If it makes a provider valid, extend
`validate_runtime()` in `base.py`.

---

## 2. Security primitives

### `security/password.py` — hashing + policy

Uses `bcrypt` directly (no passlib).

- `hash_password(plain)` — bcrypt with `settings.security.bcrypt_rounds`; rejects
  passwords over 72 bytes (bcrypt's limit) with `PasswordPolicyError`.
- `verify_password(plain, hashed | None) -> bool` — **never raises**; returns `False`
  for a missing/malformed hash (used on the login path so a nonexistent user and a wrong
  password are indistinguishable).
- `validate_password_policy(password)` — enforces length + uppercase/number/symbol per
  `SecuritySettings`; raises `PasswordPolicyError` listing **all** violations at once.

### `security/tokens.py` — JWT + refresh tokens

Two different token designs, on purpose:

**Access token — a signed JWT** (self-describing, no DB lookup to authorize):

- `create_access_token(*, subject, roles, permissions, …)` → HS256 JWT with claims
  `sub`, `type="access"`, `iat`, `exp`, `iss`, `aud`, `jti`, and the user's `roles[]` and
  `permissions[]` **embedded**. Authorization is therefore a claim check, not a query.
- `decode_token(token, *, expected_type=ACCESS)` — validates signature, expiry,
  `audience`, `issuer`, and the `type` claim; raises `TokenError` on any failure.

**Refresh token — an opaque random string** (never a JWT):

- `generate_refresh_token_value()` = `secrets.token_urlsafe(48)`.
- `hash_refresh_token(raw)` = SHA-256 hex. **Only the hash is stored** in the database.
- `create_refresh_token()` → `(raw_value, token_hash, expires_at)`.

This split enables **refresh-token rotation with reuse detection** — see
[BACKEND_API.md](../modules/BACKEND_API.md) §Auth and
[BACKEND_SERVICES.md](../modules/BACKEND_SERVICES.md) §AuthService.

---

## 3. The error envelope

### `errors.py` — typed exceptions

Services and repositories raise these — **never** FastAPI's `HTTPException`. Each carries
a machine-readable `code` and an HTTP `status_code`.

| Exception | `code` | HTTP |
|---|---|---|
| `AppError` (base) | `error` | 500 |
| `ValidationAppError` | `validation_error` | 422 |
| `BadRequestError` | `bad_request` | 400 |
| `AuthenticationError` | `authentication_failed` | 401 |
| `InvalidCredentialsError` | `invalid_credentials` | 401 |
| `InactiveUserError` | `inactive_user` | 401 |
| `TokenInvalidError` | `token_invalid` | 401 |
| `PermissionDeniedError` | `permission_denied` | 403 |
| `NotFoundError` | `not_found` | 404 |
| `ConflictError` | `conflict` | 409 |
| `RateLimitError` | `rate_limited` | 429 |
| `ServiceUnavailableError` | `service_unavailable` | 503 |

### `exception_handlers.py` — one place shapes every error

`register_exception_handlers(app)` attaches four handlers, all emitting the canonical
`ErrorResponse` and stamping `meta.request_id`:

- **`AppError`** → its own status/code/message/details.
- **`RequestValidationError`** → 422, `validation_error`, per-field details.
- **`StarletteHTTPException`** → `http_<status>`.
- **`Exception`** (catch-all) → routed through `report_exception(...)`; the message is the
  real error only when `settings.debug`, otherwise a generic string; `internal_error`, 500.

**Envelope shapes** (defined in `app/schemas/common.py`):

```jsonc
// success
{ "success": true,  "data": <payload>, "meta": { "request_id": "…", "timestamp": "…" } }
// error
{ "success": false, "error": { "code": "…", "message": "…", "details": [{"field","message"}] },
  "meta": { "request_id": "…", "timestamp": "…" } }
```

> Middleware-level rejections (rate limit, oversized body, maintenance) run *outside* the
> handler stack and emit a similar body **without** `meta`.

---

## 4. The middleware stack

### `middleware.py`

`register_middleware(app)` installs the custom stack. Because middleware is added
"last-added-runs-first", the **effective request order** is:

```
CORS → context → access-log → performance → rate-limit → sanitization → security-headers → maintenance → routing
```

(`CORSMiddleware` is added separately in `main.py` and is therefore outermost.)

| Middleware | Gated by | Responsibility |
|---|---|---|
| `RequestContextMiddleware` | always | Read/create `X-Request-ID`; capture client IP (first `X-Forwarded-For` hop) + user-agent into ContextVars; echo `X-Request-ID` on the response |
| `AccessLogMiddleware` | always | One structured log line per request (method/path/status/duration) |
| `PerformanceMonitoringMiddleware` | `observability.performance_monitoring_enabled` | In-flight gauge, per-route latency histogram, slow-request counter + `Server-Timing` header |
| `RateLimitMiddleware` | `security.rate_limit_enabled` | Per-client-IP fixed window; 429 + `Retry-After` on breach; `X-RateLimit-*` headers otherwise. Health URL exempt |
| `InputSanitizationMiddleware` | `observability.input_sanitization_enabled` | Reject oversized bodies (413), non-UTF-8 (400), and disallowed control characters (400). Multipart exempt from the control-char scan |
| `SecurityHeadersMiddleware` | `security.security_headers_enabled` | `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, COOP/CORP, plus HSTS/CSP/Permissions-Policy from config |
| `MaintenanceModeMiddleware` | `features.enable_maintenance_mode` | 503 for everything except the health URL and `/` |

### Supporting modules

- **`request_context.py`** — async-safe `ContextVar`s for `request_id`, `client_ip`,
  `user_agent`, set by the context middleware and read by logging, audit, and error
  reporting. Getters: `get_request_id()`, `get_client_ip()`, `get_user_agent()`.
- **`rate_limit.py`** — `RateLimiter` ABC with an `InMemoryRateLimiter` default
  (thread-safe fixed window). Swap in a Redis-backed limiter with no call-site changes.
- **`metrics_bridge.py`** — lazy `increment_metric(...)` / `set_gauge_metric(...)` helpers
  that resolve the collector on call, avoiding an import cycle between middleware and
  observability.

---

## 5. Logging

### `logging.py`

- `configure_logging(settings)` — idempotent; sets the root level, a stdout handler, and
  (if `logging.file_enabled`) a rotating file handler (10 MiB × 5 backups).
- `RequestIdFilter` injects the current `request_id` into every record (`-` outside a
  request).
- `JsonFormatter` emits `{timestamp, level, logger, request_id, message, exception?}` when
  `LOGGING__FORMAT=json`. Console format is
  `time | LEVEL | logger | [request_id] | message`.

Every log line is therefore correlated to a request via `[request_id]`, and the same id
appears in the response header and any error envelope — the thread you follow when
debugging.

---

## 6. Observability (`observability/`)

- **`metrics.py`** — `MetricsCollector` ABC with an in-memory implementation. Tracks
  request totals (by status class / method), server errors, in-flight gauge, and a
  per-`(method, route)` latency histogram (buckets 5ms–10s). Renders as **JSON** or
  **Prometheus** text. Exposed via `GET /api/v1/metrics` (see
  [BACKEND_API.md](../modules/BACKEND_API.md)).
- **`error_monitoring.py`** — `report_exception(...)` is the single capture seam for
  unhandled errors; increments `unhandled_exceptions_total`, builds an `ErrorContext`
  from the request ContextVars, and **never raises**. `LoggingErrorReporter` is the
  default; a DSN would select an SDK reporter later.
- **`sanitization.py`** — pure helpers `contains_control_characters(text)` and
  `sanitize_text(text)` used by the sanitization middleware (allowed whitespace `\t \n \r`;
  strips other C0 controls and null bytes).

---

## 7. How it all wires together (`app/main.py`)

The application factory `create_app()` assembles everything in order:

1. `configure_logging(settings)` — so even startup logs honor the format.
2. Build the `FastAPI` app (title/version/debug and docs URLs from settings).
3. Add `CORSMiddleware` from `settings.security`.
4. `register_middleware(app)` — the custom stack above.
5. `register_exception_handlers(app)` — the error envelope.
6. Top-level `GET /health` and `GET /api/v1/version`.
7. Mount `/files` static route when storage is local/network.
8. Include the versioned API router under `settings.api.v1_prefix`.

The `lifespan` context logs startup, warns if maintenance mode is on, and disposes the
DB engine on shutdown. Because **everything is read from `settings`**, the same image
runs in any environment with only configuration changes.

---

## Related

- [BACKEND_API.md](../modules/BACKEND_API.md) — how endpoints consume DI + guards
- [BACKEND_SERVICES.md](../modules/BACKEND_SERVICES.md) — `AuthService` uses the token/password primitives
- [ENVIRONMENT_VARIABLES.md](../ENVIRONMENT_VARIABLES.md) — every setting as an env var
