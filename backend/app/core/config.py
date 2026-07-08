"""
Configuration entry point.

The full, enterprise configuration architecture lives in `app.core.settings`.
This module is the stable import surface for the rest of the app:

    from app.core.config import settings

`settings` is the cached, validated singleton. Import it anywhere; never read
`os.environ` directly, never hardcode URLs/secrets/paths, and never duplicate
configuration — add it to the appropriate group in `app.core.settings.groups`.
"""

from __future__ import annotations

from app.core.settings import (
    AIProvider,
    EmailProvider,
    Environment,
    LogFormat,
    Settings,
    StorageProvider,
    get_settings,
)

# Cached, validated singleton (fail-fast constructed at import time).
settings: Settings = get_settings()

__all__ = [
    "settings",
    "get_settings",
    "Settings",
    "Environment",
    "AIProvider",
    "StorageProvider",
    "EmailProvider",
    "LogFormat",
]
