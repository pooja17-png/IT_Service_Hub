"""
Authentication endpoints: login, refresh, logout.

Thin HTTP adapters over :class:`~app.services.auth_service.AuthService`. They
translate request/response schemas and delegate all logic to the service; typed
service errors are rendered by the global exception handlers, so there is no
try/except noise here. Every response uses the standard success envelope.
"""

from __future__ import annotations

from fastapi import APIRouter, status

from app.api.deps import AuthServiceDep, CurrentUserDep
from app.schemas.auth import LoginRequest, LogoutRequest, RefreshRequest, TokenPair
from app.schemas.common import Envelope, MessageResponse

router = APIRouter()


@router.post(
    "/login",
    response_model=Envelope[TokenPair],
    summary="Authenticate and obtain an access/refresh token pair",
)
async def login(payload: LoginRequest, auth: AuthServiceDep) -> Envelope[TokenPair]:
    pair = await auth.authenticate(email=payload.email, password=payload.password)
    return Envelope(data=pair)


@router.post(
    "/refresh",
    response_model=Envelope[TokenPair],
    summary="Rotate a refresh token for a fresh token pair",
)
async def refresh(payload: RefreshRequest, auth: AuthServiceDep) -> Envelope[TokenPair]:
    # A later sprint may source the token from an HTTP-only cookie; for now it's
    # in the body. Guard here keeps the service contract clean.
    from app.core.errors import TokenInvalidError

    if not payload.refresh_token:
        raise TokenInvalidError("A refresh token is required.")
    pair = await auth.refresh(raw_refresh_token=payload.refresh_token)
    return Envelope(data=pair)


@router.post(
    "/logout",
    response_model=Envelope[MessageResponse],
    status_code=status.HTTP_200_OK,
    summary="Revoke the current session's refresh token(s)",
)
async def logout(
    payload: LogoutRequest,
    auth: AuthServiceDep,
    user: CurrentUserDep,
) -> Envelope[MessageResponse]:
    await auth.logout(user=user, raw_refresh_token=payload.refresh_token)
    return Envelope(data=MessageResponse(message="Logged out."))
