"""
Metrics endpoint.

Exposes the in-process metrics registry for scraping/inspection. Content is
negotiated so one endpoint serves both worlds:

* ``Accept: application/json`` (or ``?format=json``) → a JSON snapshot for
  dashboards and humans.
* otherwise → Prometheus text exposition, the default scrape format.

Deliberately unauthenticated (standard for a Prometheus target) and carries no
PII — only request counts, status classes, and latency aggregates. Restrict
network access to it at the gateway/ingress if needed. Returns 404 when metrics
are disabled by configuration so the surface disappears cleanly.
"""

from __future__ import annotations

from fastapi import APIRouter, Query, Request
from fastapi.responses import PlainTextResponse, Response

from app.core.config import settings
from app.core.errors import NotFoundError
from app.core.observability.metrics import (
    get_metrics_collector,
    render_json,
    render_prometheus,
)
from app.schemas.common import Envelope

router = APIRouter()

PROMETHEUS_CONTENT_TYPE = "text/plain; version=0.0.4; charset=utf-8"


@router.get("", summary="Application metrics (Prometheus text or JSON)")
async def metrics(
    request: Request,
    format: str | None = Query(default=None, pattern="^(json|prometheus)$"),
) -> Response:
    if not settings.observability.metrics_enabled:
        raise NotFoundError("Metrics endpoint is disabled.")

    snapshot = get_metrics_collector().snapshot()

    wants_json = format == "json" or (
        format is None and "application/json" in request.headers.get("accept", "")
    )
    if wants_json:
        return Response(
            content=Envelope(data=render_json(snapshot)).model_dump_json(),
            media_type="application/json",
        )

    if not settings.observability.metrics_prometheus_format:
        # Operator disabled the text format → fall back to JSON.
        return Response(
            content=Envelope(data=render_json(snapshot)).model_dump_json(),
            media_type="application/json",
        )

    return PlainTextResponse(
        content=render_prometheus(snapshot), media_type=PROMETHEUS_CONTENT_TYPE
    )
