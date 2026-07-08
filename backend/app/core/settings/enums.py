"""Enumerations shared across the configuration groups.

Using enums (instead of raw strings) eliminates magic strings: provider/env
selection is validated by Pydantic at load time, and switching a provider is a
single config value drawn from a closed, documented set.
"""

from __future__ import annotations

from enum import Enum


class Environment(str, Enum):
    """Deployment environments the app can run in."""

    LOCAL = "local"
    DEVELOPMENT = "development"
    QA = "qa"
    STAGING = "staging"
    UAT = "uat"
    PRODUCTION = "production"

    @property
    def is_deployed(self) -> bool:
        """True for any non-local environment (stricter validation applies)."""
        return self is not Environment.LOCAL


class AIProvider(str, Enum):
    """Supported AI providers. Switching providers is a config change only."""

    GEMINI = "gemini"
    OPENAI = "openai"
    AZURE_OPENAI = "azure-openai"
    CLAUDE = "claude"
    OLLAMA = "ollama"


class StorageProvider(str, Enum):
    """Supported file-storage backends."""

    LOCAL = "local"
    NETWORK = "network"
    AZURE_BLOB = "azure-blob"
    AWS_S3 = "aws-s3"
    GCS = "gcs"


class EmailProvider(str, Enum):
    """Supported email backends."""

    SMTP = "smtp"
    MICROSOFT365 = "microsoft365"
    CONSOLE = "console"  # dev/test: write emails to the log instead of sending


class LogFormat(str, Enum):
    """Log output formats."""

    CONSOLE = "console"
    JSON = "json"


class CookieSameSite(str, Enum):
    """Cookie SameSite policies."""

    LAX = "lax"
    STRICT = "strict"
    NONE = "none"
