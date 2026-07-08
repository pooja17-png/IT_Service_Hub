"""
Authentication service — login, logout, and refresh-token rotation.

This orchestrates the whole credential lifecycle over the repositories and the
security primitives, and records the corresponding audit events. It contains no
HTTP concepts (that's the endpoint's job) — it raises typed
:mod:`app.core.errors` that the handlers translate.

Refresh flow (rotation + reuse detection)
------------------------------------------
* Login issues an access token *and* a refresh token; the refresh token's hash
  is persisted, a session row is opened, and ``login.succeeded`` is audited.
* Refresh validates the presented refresh token against its stored hash, then
  **rotates**: the old token is revoked and linked to a freshly-issued one.
* If a token that is already revoked (i.e. previously rotated) is presented, that
  is treated as **reuse / theft** — every refresh token for the user is revoked,
  a ``token.reuse_detected`` event is audited, and the request is rejected.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.errors import (
    InactiveUserError,
    InvalidCredentialsError,
    TokenInvalidError,
)
from app.core.request_context import get_client_ip, get_user_agent
from app.core.security.password import verify_password
from app.core.security.tokens import (
    create_access_token,
    create_refresh_token,
    hash_refresh_token,
)
from app.models.audit_log import AuditAction, AuditOutcome
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.models.user_session import UserSession
from app.repositories.refresh_token import RefreshTokenRepository
from app.repositories.user import UserRepository
from app.repositories.user_session import UserSessionRepository
from app.schemas.auth import TokenPair
from app.services.audit_service import AuditService


def _now() -> datetime:
    return datetime.now(tz=timezone.utc)


class AuthService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session
        self._users = UserRepository(session)
        self._refresh_tokens = RefreshTokenRepository(session)
        self._sessions = UserSessionRepository(session)
        self._audit = AuditService(session)

    # --- login --------------------------------------------------------------
    async def authenticate(self, *, email: str, password: str) -> TokenPair:
        """Verify credentials and, on success, issue a token pair."""
        user = await self._users.get_by_email(email)

        # Uniform failure for unknown user OR bad password (no user enumeration).
        if user is None or not verify_password(password, user.hashed_password):
            await self._audit.log(
                AuditAction.LOGIN_FAILED,
                outcome=AuditOutcome.FAILURE,
                actor_label=email,
                metadata={"reason": "invalid_credentials"},
            )
            # Persist the audit record even though the request will error out.
            await self._session.commit()
            raise InvalidCredentialsError()

        if not user.is_active:
            await self._audit.log(
                AuditAction.LOGIN_FAILED,
                outcome=AuditOutcome.FAILURE,
                actor_id=user.id,
                actor_label=user.email,
                metadata={"reason": "inactive_account", "status": user.status.value},
            )
            await self._session.commit()
            raise InactiveUserError()

        pair = await self._issue_token_pair(user)
        await self._open_session(user)
        await self._audit.log(
            AuditAction.LOGIN_SUCCEEDED,
            actor_id=user.id,
            actor_label=user.email,
        )
        return pair

    # --- refresh ------------------------------------------------------------
    async def refresh(self, *, raw_refresh_token: str) -> TokenPair:
        """Validate + rotate a refresh token, returning a fresh pair."""
        token_hash = hash_refresh_token(raw_refresh_token)
        record = await self._refresh_tokens.get_by_hash(token_hash)

        if record is None:
            raise TokenInvalidError("Refresh token is not recognized.")

        # Reuse of an already-revoked token → likely theft. Revoke everything.
        # This mass-revocation and its audit record MUST survive even though we
        # then reject the request: we commit them explicitly, because the
        # request transaction rolls back on the raised error and would otherwise
        # discard the theft response.
        if record.revoked_at is not None:
            await self._refresh_tokens.revoke_all_for_user(record.user_id)
            await self._audit.log(
                AuditAction.TOKEN_REUSE_DETECTED,
                outcome=AuditOutcome.FAILURE,
                actor_id=record.user_id,
                metadata={"refresh_token_id": str(record.id)},
            )
            await self._session.commit()
            raise TokenInvalidError("Refresh token has been revoked.")

        if not record.is_valid(now=_now()):
            raise TokenInvalidError("Refresh token has expired.")

        user = await self._users.get(record.user_id)
        if user is None or not user.is_active:
            raise TokenInvalidError("Account is no longer active.")

        # Rotate: issue new pair, then revoke old token linked to the successor.
        pair, new_record = await self._issue_token_pair(user, return_record=True)
        await self._refresh_tokens.revoke(record, replaced_by_id=new_record.id)

        await self._audit.log(
            AuditAction.TOKEN_REFRESHED,
            actor_id=user.id,
            actor_label=user.email,
        )
        return pair

    # --- logout -------------------------------------------------------------
    async def logout(self, *, user: User, raw_refresh_token: str | None) -> None:
        """Revoke the presented refresh token (or all of the user's) and end
        their sessions."""
        if raw_refresh_token:
            record = await self._refresh_tokens.get_by_hash(
                hash_refresh_token(raw_refresh_token)
            )
            if record is not None and record.user_id == user.id:
                await self._refresh_tokens.revoke(record)
            else:
                # Token unknown/mismatched — revoke all as a safe default.
                await self._refresh_tokens.revoke_all_for_user(user.id)
        else:
            await self._refresh_tokens.revoke_all_for_user(user.id)

        await self._sessions.end_all_for_user(user.id)
        await self._audit.log(
            AuditAction.LOGOUT,
            actor_id=user.id,
            actor_label=user.email,
        )

    # --- helpers ------------------------------------------------------------
    async def _issue_token_pair(
        self, user: User, *, return_record: bool = False
    ) -> TokenPair | tuple[TokenPair, RefreshToken]:
        access_token = create_access_token(
            subject=user.id,
            roles=sorted(user.role_codes),
            permissions=sorted(user.permission_codes),
        )
        raw_refresh, refresh_hash, expires_at = create_refresh_token()

        record = RefreshToken(
            user_id=user.id,
            token_hash=refresh_hash,
            expires_at=expires_at,
            user_agent=get_user_agent(),
            ip_address=get_client_ip(),
        )
        record = await self._refresh_tokens.add(record)

        pair = TokenPair(
            access_token=access_token,
            refresh_token=raw_refresh,
            expires_in=settings.security.access_token_expire_minutes * 60,
        )
        return (pair, record) if return_record else pair

    async def _open_session(self, user: User) -> UserSession:
        now = _now()
        session_row = UserSession(
            user_id=user.id,
            last_seen_at=now,
            expires_at=now + timedelta(minutes=settings.security.session_timeout_minutes),
            user_agent=get_user_agent(),
            ip_address=get_client_ip(),
        )
        return await self._sessions.add(session_row)
