"""
Configuration groups — one nested model per concern.

Each group is a plain Pydantic `BaseModel`. The top-level `Settings`
(`base.py`) mounts them and populates them from the environment using the
`GROUP__FIELD` convention (double-underscore nested delimiter), e.g.:

    DATABASE__URL           -> settings.database.url
    SECURITY__CORS_ORIGINS  -> settings.security.cors_origins
    AI__PROVIDER            -> settings.ai.provider

No group reads the environment itself and no defaults contain real secrets.
"""

from __future__ import annotations

from typing import Annotated

from pydantic import BaseModel, Field, field_validator
from pydantic_settings import NoDecode

from app.core.settings.enums import (
    AIProvider,
    CookieSameSite,
    EmailProvider,
    LogFormat,
    StorageProvider,
)


class APISettings(BaseModel):
    """API surface configuration — no URL is ever hardcoded at a call site."""

    v1_prefix: str = "/api/v1"
    public_base_url: str = "http://localhost:8000"
    ws_base_url: str = "ws://localhost:8000/ws"

    @property
    def openapi_url(self) -> str:
        return f"{self.v1_prefix}/openapi.json"

    @property
    def health_url(self) -> str:
        return "/health"

    @property
    def version_url(self) -> str:
        return f"{self.v1_prefix}/version"


class SecuritySettings(BaseModel):
    """Auth, CORS, rate limiting, password policy, cookies, headers."""

    # JWT / tokens
    jwt_secret_key: str = "change-me"
    jwt_algorithm: str = "HS256"
    jwt_issuer: str = "it-service-hub"
    jwt_audience: str = "it-service-hub-clients"
    access_token_expire_minutes: int = 30
    refresh_token_expire_minutes: int = 60 * 24 * 7  # 7 days
    session_timeout_minutes: int = 60

    # Password hashing — bcrypt work factor. Higher = slower = more resistant to
    # brute force. 12 is a sensible enterprise default; tune per hardware.
    bcrypt_rounds: int = 12

    # CORS — NoDecode so pydantic-settings passes the raw comma-separated string
    # to our validator instead of attempting to JSON-decode it.
    cors_origins: Annotated[list[str], NoDecode] = Field(
        # Both hostnames for the Vite dev server (5173) and preview (4173): some
        # browsers/tools resolve `127.0.0.1` where others use `localhost`, and the
        # two are distinct CORS origins. Allowing both avoids a cross-origin block
        # when the SPA is opened on one and the API is addressed as the other.
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:4173",
            "http://127.0.0.1:4173",
        ]
    )
    cors_allow_credentials: bool = True

    # Rate limiting
    rate_limit_enabled: bool = True
    rate_limit_per_minute: int = 100

    # Password policy
    password_min_length: int = 12
    password_require_uppercase: bool = True
    password_require_number: bool = True
    password_require_symbol: bool = True

    # Cookies
    cookie_secure: bool = False
    cookie_samesite: CookieSameSite = CookieSameSite.LAX
    cookie_domain: str = ""

    # Response hardening
    security_headers_enabled: bool = True
    #: Content-Security-Policy. The API serves JSON + Swagger/ReDoc; the default
    #: is restrictive but permits the docs UIs' inline/CDN assets. Set to "" to
    #: omit the header (e.g. when a gateway owns CSP).
    content_security_policy: str = (
        "default-src 'self'; "
        "img-src 'self' data: https:; "
        "style-src 'self' 'unsafe-inline' https:; "
        "script-src 'self' 'unsafe-inline' https:; "
        "frame-ancestors 'none'; "
        "base-uri 'self'; "
        "form-action 'self'"
    )
    #: Permissions-Policy — disables powerful browser features by default.
    permissions_policy: str = "geolocation=(), microphone=(), camera=(), payment=()"
    #: Send HSTS. Disable for plain-HTTP local dev to avoid pinning localhost.
    hsts_enabled: bool = True

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_csv(cls, value: object) -> object:
        """Accept a comma-separated string or a real list for CORS origins."""
        if isinstance(value, str):
            return [o.strip() for o in value.split(",") if o.strip()]
        return value


class DatabaseSettings(BaseModel):
    """Primary/test/replica/backup DSNs — credentials never live in code."""

    url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/it_service_hub"
    test_url: str = ""
    read_replica_url: str = ""
    backup_url: str = ""
    pool_size: int = 5
    max_overflow: int = 10
    echo: bool = False

    @property
    def effective_read_url(self) -> str:
        """Read queries use the replica when configured, else the primary."""
        return self.read_replica_url or self.url


class AISettings(BaseModel):
    """Multi-provider AI configuration. Switching providers = change `provider`.

    Beyond LLM provider selection this also configures the RAG engine: the
    embedding model, chunking, retrieval top-k, and the confidence threshold
    below which the engine refuses to answer (the anti-hallucination guarantee).
    Gemini is the initial LLM provider (the blueprint's chosen default), so the
    default ``provider`` here is :attr:`AIProvider.GEMINI`.
    """

    # --- LLM provider selection --------------------------------------------
    provider: AIProvider = AIProvider.GEMINI
    timeout_seconds: int = 60
    # Generation controls (kept low: this is a grounded, extractive assistant,
    # not a creative writer — determinism aids trust and testability).
    temperature: float = 0.1
    max_output_tokens: int = 1024

    gemini_api_key: str = ""
    gemini_model: str = "gemini-1.5-pro"

    openai_api_key: str = ""
    openai_model: str = "gpt-4o"

    azure_openai_api_key: str = ""
    azure_openai_endpoint: str = ""
    azure_openai_deployment: str = ""
    azure_openai_api_version: str = "2024-06-01"

    claude_api_key: str = ""
    claude_model: str = "claude-sonnet-5"

    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3"

    # --- Embeddings (Sentence Transformers) --------------------------------
    #: The embedding model name. all-MiniLM-L6-v2 → 384-dim, fast, strong for
    #: retrieval. ``embedding_dimension`` MUST match the model; it also sizes the
    #: pgvector column, so changing the model implies a migration.
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    embedding_dimension: int = 384

    # --- Chunking ----------------------------------------------------------
    chunk_size: int = 800  # target characters per chunk
    chunk_overlap: int = 120  # characters shared between adjacent chunks

    # --- Retrieval / RAG ---------------------------------------------------
    retrieval_top_k: int = 6  # chunks fed to the LLM as grounding context
    #: Minimum retrieval similarity for a chunk to count as usable evidence.
    retrieval_min_score: float = 0.25
    #: Below this final answer confidence the engine refuses to answer and
    #: instead recommends resources / offers a support ticket (never invents).
    min_confidence: float = 0.35
    #: How many prior conversation turns to carry as memory context.
    memory_window: int = 6

    def active_credentials_present(self) -> bool:
        """Whether the currently-selected provider has the creds it needs."""
        match self.provider:
            case AIProvider.GEMINI:
                return bool(self.gemini_api_key)
            case AIProvider.OPENAI:
                return bool(self.openai_api_key)
            case AIProvider.AZURE_OPENAI:
                return bool(self.azure_openai_api_key and self.azure_openai_endpoint)
            case AIProvider.CLAUDE:
                return bool(self.claude_api_key)
            case AIProvider.OLLAMA:
                return bool(self.ollama_base_url)  # self-hosted, no key
        return False


class StorageSettings(BaseModel):
    """Pluggable file storage. Switching backends = change `provider`."""

    provider: StorageProvider = StorageProvider.LOCAL

    local_path: str = "./var/storage"
    network_path: str = ""

    azure_connection_string: str = ""
    azure_container: str = ""

    s3_bucket: str = ""
    s3_region: str = ""
    s3_access_key_id: str = ""
    s3_secret_access_key: str = ""

    gcs_bucket: str = ""
    gcs_credentials_json: str = ""


class EmailSettings(BaseModel):
    """Pluggable email delivery. Switching backends = change `provider`."""

    provider: EmailProvider = EmailProvider.CONSOLE
    from_address: str = "no-reply@itservicehub.example.com"
    from_name: str = "IT Service Hub"

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_use_tls: bool = True

    m365_tenant_id: str = ""
    m365_client_id: str = ""
    m365_client_secret: str = ""


class FeatureSettings(BaseModel):
    """Feature flags — enable/disable capabilities without code changes."""

    enable_ai: bool = True
    enable_analytics: bool = True
    enable_notifications: bool = True
    enable_feedback: bool = True
    enable_video_upload: bool = True
    enable_newsletter: bool = True
    enable_maintenance_mode: bool = False
    enable_debug_mode: bool = False


class ObservabilitySettings(BaseModel):
    """Metrics, error monitoring, performance tracking, and input hardening.

    Every observability concern is a toggle + threshold here so operators tune
    monitoring per environment without code changes. Backends are pluggable
    (in-process metrics registry now; Prometheus/Sentry drop in later behind the
    same interfaces), so enabling a real backend is configuration, not a rewrite.
    """

    # --- Metrics -----------------------------------------------------------
    #: Expose the in-process metrics registry at ``/api/v1/metrics``.
    metrics_enabled: bool = True
    #: Emit Prometheus text exposition (vs. JSON) when the client asks for it.
    metrics_prometheus_format: bool = True

    # --- Performance monitoring --------------------------------------------
    #: Record per-request latency into the metrics registry.
    performance_monitoring_enabled: bool = True
    #: Requests slower than this are logged as "slow" for investigation (ms).
    slow_request_ms: int = 1000

    # --- Error monitoring --------------------------------------------------
    #: Route unhandled exceptions through the pluggable error reporter.
    error_monitoring_enabled: bool = True
    #: Optional Sentry-style DSN. Empty → the logging reporter is used. A real
    #: SDK-backed reporter is selected by the factory when this is populated.
    error_monitoring_dsn: str = ""
    #: Sample rate for captured errors (1.0 = capture everything).
    error_sample_rate: float = 1.0

    # --- Input hardening ---------------------------------------------------
    #: Strip control characters / null bytes from inbound text and reject
    #: oversized bodies before they reach handlers.
    input_sanitization_enabled: bool = True
    #: Maximum accepted request body size in bytes (default 5 MiB). Uploads use
    #: their own streaming path and are exempt.
    max_request_body_bytes: int = 5 * 1024 * 1024


class LoggingSettings(BaseModel):
    """Configurable logging: level, format, and optional file sink."""

    level: str = "INFO"
    format: LogFormat = LogFormat.CONSOLE
    file_enabled: bool = False
    file_path: str = "./var/logs/app.log"

    @field_validator("level", mode="before")
    @classmethod
    def normalize_level(cls, value: object) -> object:
        if isinstance(value, str):
            return value.upper()
        return value

    @field_validator("level")
    @classmethod
    def validate_level(cls, value: str) -> str:
        allowed = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
        if value not in allowed:
            raise ValueError(f"level must be one of {sorted(allowed)}")
        return value
