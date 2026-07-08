"""
Health endpoints under the versioned API.

Two distinct probes, because orchestration needs them separately:

* **liveness** — "is the process up?" — no dependencies, never touches the DB, so
  a slow/broken database doesn't cause pods to be killed.
* **readiness** — "can it serve traffic?" — actually checks the database
  connection, so a load balancer stops routing to an instance that can't reach
  its store.

A top-level ``/health`` liveness route is also kept in the app factory for
load-balancer defaults that probe the root path.
"""

from __future__ import annotations

from fastapi import APIRouter
from sqlalchemy import text

from app.api.deps import SessionDep
from app.core.config import settings
from app.schemas.common import Envelope

router = APIRouter()


@router.get("/live", summary="Liveness probe")
async def liveness() -> Envelope[dict]:
    return Envelope(data={"status": "ok", "service": settings.project_name})


@router.get("/ready", summary="Readiness probe (checks the database)")
async def readiness(session: SessionDep) -> Envelope[dict]:
    db_ok = True
    try:
        await session.execute(text("SELECT 1"))
    except Exception:  # noqa: BLE001 - readiness reports, never raises
        db_ok = False

    return Envelope(
        data={
            "status": "ok" if db_ok else "degraded",
            "checks": {"database": "ok" if db_ok else "unavailable"},
        }
    )
