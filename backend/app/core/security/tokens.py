"""
JWT and refresh-token primitives.

Two credential kinds, deliberately different in nature:

* **Access token** — a short-lived, stateless JWT signed with the configured
  secret/algorithm. It carries the user id (``sub``), roles, and permissions so
  most authorization decisions need no database round-trip. Verified purely by
  signature + claims; issuer/audience are checked to prevent token confusion.

* **Refresh token** — a long-lived, *opaque* high-entropy random string. It is
  NOT a JWT: we return the raw value to the client once and store only its
  SHA-256 hash server-side (see :class:`~app.models.refresh_token.RefreshToken`),
  which makes tokens revocable and rotation/reuse-detection possible.

All lifetimes come from ``settings.security`` — never hardcoded.
"""

from __future__ import annotations

import enum
import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt

from app.core.config import settings


class TokenType(str, enum.Enum):
    """The ``type`` claim, so an access token can never be used as a refresh
    token (or vice versa) even if the signature validates."""

    ACCESS = "access"
    REFRESH = "refresh"  # reserved; refresh tokens are opaque, not JWTs


class TokenError(Exception):
    """Raised when a token is malformed, expired, or fails claim validation."""


def _now() -> datetime:
    return datetime.now(tz=timezone.utc)


def create_access_token(
    *,
    subject: str | uuid.UUID,
    roles: list[str] | None = None,
    permissions: list[str] | None = None,
    expires_delta: timedelta | None = None,
    extra_claims: dict[str, Any] | None = None,
) -> str:
    """
    Mint a signed access-token JWT.

    ``subject`` is the user id. ``roles``/``permissions`` are embedded so the
    common authorization path is a claim check rather than a DB query.
    """
    cfg = settings.security
    issued_at = _now()
    expire = issued_at + (
        expires_delta or timedelta(minutes=cfg.access_token_expire_minutes)
    )

    claims: dict[str, Any] = {
        "sub": str(subject),
        "type": TokenType.ACCESS.value,
        "iat": issued_at,
        "exp": expire,
        "iss": cfg.jwt_issuer,
        "aud": cfg.jwt_audience,
        "jti": secrets.token_urlsafe(16),
        "roles": roles or [],
        "permissions": permissions or [],
    }
    if extra_claims:
        claims.update(extra_claims)

    return jwt.encode(claims, cfg.jwt_secret_key, algorithm=cfg.jwt_algorithm)


def decode_token(token: str, *, expected_type: TokenType = TokenType.ACCESS) -> dict[str, Any]:
    """
    Decode and fully validate a JWT (signature, expiry, issuer, audience, type).

    Raises :class:`TokenError` on any failure so callers branch on one exception.
    """
    cfg = settings.security
    try:
        payload = jwt.decode(
            token,
            cfg.jwt_secret_key,
            algorithms=[cfg.jwt_algorithm],
            audience=cfg.jwt_audience,
            issuer=cfg.jwt_issuer,
        )
    except JWTError as exc:
        raise TokenError(f"Invalid token: {exc}") from exc

    if payload.get("type") != expected_type.value:
        raise TokenError(
            f"Unexpected token type: expected '{expected_type.value}', "
            f"got '{payload.get('type')}'."
        )
    return payload


# --- Refresh tokens (opaque; stored hashed) ---------------------------------
def generate_refresh_token_value() -> str:
    """Generate a new high-entropy opaque refresh token (the raw client value)."""
    return secrets.token_urlsafe(48)


def hash_refresh_token(raw_token: str) -> str:
    """SHA-256 hex digest of a raw refresh token — this is what we persist.

    SHA-256 (not bcrypt) is appropriate here: the input is already high-entropy
    random, so it isn't brute-forceable, and lookups on refresh must be fast."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_refresh_token(*, expires_delta: timedelta | None = None) -> tuple[str, str, datetime]:
    """
    Create a refresh token, returning ``(raw_value, token_hash, expires_at)``.

    The caller returns ``raw_value`` to the client and persists ``token_hash``
    plus ``expires_at`` in a :class:`RefreshToken` row.
    """
    cfg = settings.security
    raw = generate_refresh_token_value()
    expires_at = _now() + (
        expires_delta or timedelta(minutes=cfg.refresh_token_expire_minutes)
    )
    return raw, hash_refresh_token(raw), expires_at
