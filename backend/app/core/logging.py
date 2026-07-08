"""
Configurable logging.

Log level, format (console vs. JSON), and an optional file sink are all driven
by configuration (`settings.logging`), so each environment logs the way it
needs — human-readable console locally, structured JSON in deployed
environments — without any code change. Cloud log sinks can be added here later
as another configurable handler.
"""

from __future__ import annotations

import json
import logging
import sys
from logging.handlers import RotatingFileHandler
from pathlib import Path

from app.core.request_context import get_request_id
from app.core.settings import LogFormat
from app.core.settings.base import Settings


class RequestIdFilter(logging.Filter):
    """Inject the current request id onto every log record.

    Reads the request id from the per-request ContextVar so *every* log line —
    application, access, error — is correlatable to a request without threading
    the id through call signatures. Records emitted outside a request context
    (startup, background) get ``"-"``.
    """

    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = get_request_id() or "-"
        return True


class JsonFormatter(logging.Formatter):
    """Minimal, dependency-free structured JSON log formatter."""

    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "timestamp": self.formatTime(record, "%Y-%m-%dT%H:%M:%S%z"),
            "level": record.levelname,
            "logger": record.name,
            "request_id": getattr(record, "request_id", "-"),
            "message": record.getMessage(),
        }
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, ensure_ascii=False)


def _build_formatter(log_format: LogFormat) -> logging.Formatter:
    if log_format is LogFormat.JSON:
        return JsonFormatter()
    return logging.Formatter(
        "%(asctime)s | %(levelname)-8s | %(name)s | [%(request_id)s] | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )


def configure_logging(settings: Settings) -> None:
    """Configure the root logger from settings. Idempotent."""
    log_cfg = settings.logging
    formatter = _build_formatter(log_cfg.format)

    request_id_filter = RequestIdFilter()

    root = logging.getLogger()
    root.setLevel(log_cfg.level)
    # Clear existing handlers so re-configuration (tests, reloads) is clean.
    root.handlers.clear()

    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(formatter)
    console_handler.addFilter(request_id_filter)
    root.addHandler(console_handler)

    if log_cfg.file_enabled:
        file_path = Path(log_cfg.file_path)
        file_path.parent.mkdir(parents=True, exist_ok=True)
        file_handler = RotatingFileHandler(
            file_path, maxBytes=10 * 1024 * 1024, backupCount=5, encoding="utf-8"
        )
        file_handler.setFormatter(formatter)
        file_handler.addFilter(request_id_filter)
        root.addHandler(file_handler)

    logging.getLogger(__name__).debug(
        "Logging configured: level=%s format=%s file=%s",
        log_cfg.level,
        log_cfg.format.value,
        log_cfg.file_enabled,
    )
