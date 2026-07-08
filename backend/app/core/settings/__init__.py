"""
Centralized application settings package.

Exposes a single, validated `settings` object (and `get_settings()` accessor)
assembled from focused, nested configuration groups. Business logic imports
`from app.core.config import settings` and reads typed values — it never reads
`os.environ` directly and never hardcodes URLs, credentials, or feature checks.

See `base.py` for the composition root and validation rules.
"""

from app.core.settings.base import Settings, get_settings
from app.core.settings.enums import (
    AIProvider,
    EmailProvider,
    Environment,
    LogFormat,
    StorageProvider,
)

__all__ = [
    "Settings",
    "get_settings",
    "Environment",
    "AIProvider",
    "StorageProvider",
    "EmailProvider",
    "LogFormat",
]
