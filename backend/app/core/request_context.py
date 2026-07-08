"""
Per-request context propagated via :class:`contextvars.ContextVar`.

The request id is set by :class:`~app.core.middleware.RequestContextMiddleware`
at the start of each request and read anywhere downstream — exception handlers,
loggers, and the audit service — without threading it through every function
signature. ContextVars are async-task-safe, so concurrent requests never see
each other's ids.
"""

from __future__ import annotations

from contextvars import ContextVar

_request_id: ContextVar[str | None] = ContextVar("request_id", default=None)
_client_ip: ContextVar[str | None] = ContextVar("client_ip", default=None)
_user_agent: ContextVar[str | None] = ContextVar("user_agent", default=None)


def set_request_context(
    *, request_id: str, client_ip: str | None, user_agent: str | None
) -> None:
    _request_id.set(request_id)
    _client_ip.set(client_ip)
    _user_agent.set(user_agent)


def get_request_id() -> str | None:
    return _request_id.get()


def get_client_ip() -> str | None:
    return _client_ip.get()


def get_user_agent() -> str | None:
    return _user_agent.get()
