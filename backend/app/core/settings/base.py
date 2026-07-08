"""
Composition root for application settings.

`Settings` mounts every configuration group and loads values from the
environment. The active environment (`APP_ENVIRONMENT`) selects which
`.env.<environment>` file is read, so promoting between local/qa/staging/uat/
production is a matter of environment/config only — never a code change.

Startup validation (`validate_runtime`) fails fast with a clear, aggregated
error message when required configuration is missing or unsafe for the target
environment.
"""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from pydantic import Field, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.core.settings.enums import Environment
from app.core.settings.groups import (
    AISettings,
    APISettings,
    DatabaseSettings,
    EmailSettings,
    FeatureSettings,
    LoggingSettings,
    ObservabilitySettings,
    SecuritySettings,
    StorageSettings,
)

# Backend package root: .../backend  (this file is app/core/settings/base.py)
_BACKEND_ROOT = Path(__file__).resolve().parents[3]


def _resolve_env_files() -> tuple[str, ...]:
    """
    Decide which .env files to load, in increasing-precedence order.

    Precedence (later overrides earlier):
        .env.<environment>  <  .env.local  <  .env  <  real process env
    An explicit ENV_FILE overrides the environment-based file entirely.
    """
    explicit = os.getenv("ENV_FILE")
    if explicit:
        return (explicit,)

    environment = os.getenv("APP_ENVIRONMENT", Environment.LOCAL.value).strip().lower()
    candidates = [
        _BACKEND_ROOT / f".env.{environment}",
        _BACKEND_ROOT / ".env.local",
        _BACKEND_ROOT / ".env",
    ]
    return tuple(str(p) for p in candidates if p.exists())


class Settings(BaseSettings):
    """Top-level, validated application settings."""

    # --- Application metadata ------------------------------------------------
    environment: Environment = Field(default=Environment.LOCAL, alias="APP_ENVIRONMENT")
    project_name: str = Field(default="IT Service Hub API", alias="APP_PROJECT_NAME")
    version: str = Field(default="0.1.0", alias="APP_VERSION")
    debug: bool = Field(default=False, alias="APP_DEBUG")

    # --- Configuration groups (populated via GROUP__FIELD) -------------------
    api: APISettings = Field(default_factory=APISettings)
    security: SecuritySettings = Field(default_factory=SecuritySettings)
    database: DatabaseSettings = Field(default_factory=DatabaseSettings)
    ai: AISettings = Field(default_factory=AISettings)
    storage: StorageSettings = Field(default_factory=StorageSettings)
    email: EmailSettings = Field(default_factory=EmailSettings)
    features: FeatureSettings = Field(default_factory=FeatureSettings)
    logging: LoggingSettings = Field(default_factory=LoggingSettings)
    observability: ObservabilitySettings = Field(default_factory=ObservabilitySettings)

    model_config = SettingsConfigDict(
        env_file=_resolve_env_files(),
        env_file_encoding="utf-8",
        env_nested_delimiter="__",
        case_sensitive=False,
        extra="ignore",
        populate_by_name=True,
    )

    # --- Convenience ---------------------------------------------------------
    @property
    def is_production(self) -> bool:
        return self.environment is Environment.PRODUCTION

    @property
    def is_local(self) -> bool:
        return self.environment is Environment.LOCAL

    # --- Fail-fast runtime validation ---------------------------------------
    def validate_runtime(self) -> None:
        """
        Cross-field checks that can't be expressed per-field. Aggregates all
        problems and raises ONE clear error so misconfiguration is caught at
        startup, not mid-request.
        """
        errors: list[str] = []
        deployed = self.environment.is_deployed

        # Secrets must be real once deployed.
        if deployed:
            if self.security.jwt_secret_key in ("", "change-me", "change-me-in-every-environment"):
                errors.append(
                    "SECURITY__JWT_SECRET_KEY must be set to a strong secret in "
                    f"the '{self.environment.value}' environment."
                )
            if self.debug:
                errors.append("APP_DEBUG must be false in deployed environments.")
            if not self.security.cookie_secure:
                errors.append(
                    "SECURITY__COOKIE_SECURE should be true in deployed environments."
                )
            if not self.security.cors_origins:
                errors.append("SECURITY__CORS_ORIGINS must not be empty when deployed.")

        # AI: if AI is enabled, the active provider must have its credentials.
        if self.features.enable_ai and not self.ai.active_credentials_present():
            errors.append(
                f"AI is enabled but provider '{self.ai.provider.value}' is missing "
                "its required credentials/configuration (see AI__* settings)."
            )

        # Storage: the active backend must be configured.
        storage_error = self._validate_storage()
        if storage_error:
            errors.append(storage_error)

        # Email: the active backend must be configured.
        email_error = self._validate_email()
        if email_error:
            errors.append(email_error)

        if errors:
            joined = "\n  - ".join(errors)
            raise RuntimeError(
                "Invalid application configuration for environment "
                f"'{self.environment.value}':\n  - {joined}"
            )

    def _validate_storage(self) -> str | None:
        from app.core.settings.enums import StorageProvider as SP

        s = self.storage
        match s.provider:
            case SP.LOCAL:
                return None if s.local_path else "STORAGE__LOCAL_PATH is required for local storage."
            case SP.NETWORK:
                return None if s.network_path else "STORAGE__NETWORK_PATH is required for network storage."
            case SP.AZURE_BLOB:
                return (
                    None
                    if s.azure_connection_string and s.azure_container
                    else "STORAGE__AZURE_CONNECTION_STRING and STORAGE__AZURE_CONTAINER are required for azure-blob."
                )
            case SP.AWS_S3:
                return None if s.s3_bucket else "STORAGE__S3_BUCKET is required for aws-s3."
            case SP.GCS:
                return None if s.gcs_bucket else "STORAGE__GCS_BUCKET is required for gcs."
        return None

    def _validate_email(self) -> str | None:
        from app.core.settings.enums import EmailProvider as EP

        e = self.email
        match e.provider:
            case EP.CONSOLE:
                return None
            case EP.SMTP:
                return None if e.smtp_host else "EMAIL__SMTP_HOST is required for smtp email."
            case EP.MICROSOFT365:
                return (
                    None
                    if e.m365_tenant_id and e.m365_client_id and e.m365_client_secret
                    else "EMAIL__M365_TENANT_ID/CLIENT_ID/CLIENT_SECRET are required for microsoft365 email."
                )
        return None


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """
    Cached settings accessor — the single entry point.

    Constructs `Settings` once (fail-fast on malformed env), then runs
    cross-field runtime validation. Cached so the whole app shares one instance.
    """
    try:
        settings = Settings()
    except ValidationError as exc:  # malformed/invalid individual values
        raise RuntimeError(
            "Failed to load application configuration from the environment:\n"
            f"{exc}"
        ) from exc

    settings.validate_runtime()
    return settings
