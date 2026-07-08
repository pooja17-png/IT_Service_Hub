"""
Password hashing and policy enforcement.

Uses ``bcrypt`` directly (rather than passlib) — one fewer dependency layer and
it sidesteps the passlib/bcrypt 4.x version-detection incompatibility. The work
factor is config-driven (``settings.security.bcrypt_rounds``) so it can be tuned
per environment/hardware without code changes.

Password *policy* (length and character-class rules) is also config-driven via
``settings.security`` so the enterprise can tighten requirements centrally.
"""

from __future__ import annotations

import bcrypt

from app.core.config import settings

# bcrypt operates on bytes and silently truncates input beyond 72 bytes. We
# reject over-long inputs explicitly rather than hash a truncated password.
_BCRYPT_MAX_BYTES = 72


class PasswordPolicyError(ValueError):
    """Raised when a candidate password violates the configured policy."""

    def __init__(self, reasons: list[str]) -> None:
        self.reasons = reasons
        super().__init__("; ".join(reasons))


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password with bcrypt at the configured work factor."""
    password_bytes = plain_password.encode("utf-8")
    if len(password_bytes) > _BCRYPT_MAX_BYTES:
        raise PasswordPolicyError(
            [f"Password must not exceed {_BCRYPT_MAX_BYTES} bytes."]
        )
    salt = bcrypt.gensalt(rounds=settings.security.bcrypt_rounds)
    return bcrypt.hashpw(password_bytes, salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str | None) -> bool:
    """
    Verify a plaintext password against a stored bcrypt hash.

    Returns ``False`` (never raises) for a missing hash or malformed input, so
    authentication code has a single, timing-consistent boolean to branch on.
    """
    if not hashed_password:
        return False
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"), hashed_password.encode("utf-8")
        )
    except (ValueError, TypeError):
        return False


def validate_password_policy(password: str) -> None:
    """
    Enforce the configured password policy. Raises :class:`PasswordPolicyError`
    with all violations aggregated, so the caller can surface complete feedback.
    """
    cfg = settings.security
    reasons: list[str] = []

    if len(password) < cfg.password_min_length:
        reasons.append(f"Password must be at least {cfg.password_min_length} characters.")
    if cfg.password_require_uppercase and not any(c.isupper() for c in password):
        reasons.append("Password must contain an uppercase letter.")
    if cfg.password_require_number and not any(c.isdigit() for c in password):
        reasons.append("Password must contain a digit.")
    if cfg.password_require_symbol and password.isalnum():
        reasons.append("Password must contain a symbol.")

    if reasons:
        raise PasswordPolicyError(reasons)
