"""
Authentication request/response schemas.

Covers the login, refresh, and logout contracts. Access tokens are returned in
the body; the refresh token is returned once and is expected to be stored by the
client as an HTTP-only cookie in a later sprint (the cookie settings already
exist in ``settings.security``).
"""

from __future__ import annotations

from pydantic import EmailStr, Field

from app.schemas.common import AppModel


class LoginRequest(AppModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RefreshRequest(AppModel):
    """Body for the refresh endpoint. Optional because a future sprint may read
    the refresh token from an HTTP-only cookie instead of the body."""

    refresh_token: str | None = None


class LogoutRequest(AppModel):
    refresh_token: str | None = None


class TokenPair(AppModel):
    """Issued credential pair returned by login and refresh."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int = Field(description="Access-token lifetime in seconds.")


class TokenClaims(AppModel):
    """Typed view of a decoded access-token payload (used internally)."""

    sub: str
    roles: list[str] = []
    permissions: list[str] = []
    jti: str | None = None
