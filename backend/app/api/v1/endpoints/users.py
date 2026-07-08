"""
User endpoints.

``/users/me`` is the authenticated user's own profile. The remaining routes are
admin user management (list / read / create / update / soft-delete), each guarded
by the appropriate ``user:*`` permission. Listing supports pagination, search,
sorting, and status filtering via the shared :class:`ListParams`.
"""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import CurrentUserDep, UserServiceDep, require_permission
from app.models.user import UserStatus
from app.schemas.common import Envelope, ListParams, MessageResponse, Page
from app.schemas.user import CurrentUser, UserCreate, UserRead, UserUpdate

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]


@router.get(
    "/me",
    response_model=Envelope[CurrentUser],
    summary="Get the authenticated user's profile, roles, and permissions",
)
async def read_current_user(user: CurrentUserDep) -> Envelope[CurrentUser]:
    current = CurrentUser(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        status=user.status,
        is_superuser=user.is_superuser,
        roles=sorted(user.role_codes),
        permissions=sorted(user.permission_codes),
    )
    return Envelope(data=current)


# --- admin user management --------------------------------------------------
@router.get(
    "",
    response_model=Envelope[Page[UserRead]],
    dependencies=[Depends(require_permission("user:read"))],
)
async def list_users(
    _user: CurrentUserDep,
    service: UserServiceDep,
    params: ListParamsDep,
    status_filter: UserStatus | None = Query(default=None, alias="status"),
) -> Envelope[Page[UserRead]]:
    items, total = await service.list_users(params.to_query(status=status_filter))
    page = Page.build([UserRead.model_validate(u) for u in items], total, params)
    return Envelope(data=page)


@router.get(
    "/{user_id}",
    response_model=Envelope[UserRead],
    dependencies=[Depends(require_permission("user:read"))],
)
async def get_user(
    user_id: uuid.UUID, _user: CurrentUserDep, service: UserServiceDep
) -> Envelope[UserRead]:
    user = await service.get_by_id(user_id)
    return Envelope(data=UserRead.model_validate(user))


@router.post(
    "",
    response_model=Envelope[UserRead],
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("user:create"))],
)
async def create_user(
    payload: UserCreate, _user: CurrentUserDep, service: UserServiceDep
) -> Envelope[UserRead]:
    user = await service.create_user(payload)
    return Envelope(data=UserRead.model_validate(user))


@router.patch(
    "/{user_id}",
    response_model=Envelope[UserRead],
    dependencies=[Depends(require_permission("user:update"))],
)
async def update_user(
    user_id: uuid.UUID,
    payload: UserUpdate,
    actor: CurrentUserDep,
    service: UserServiceDep,
) -> Envelope[UserRead]:
    user = await service.update_user(user_id, payload, actor)
    return Envelope(data=UserRead.model_validate(user))


@router.delete(
    "/{user_id}",
    response_model=Envelope[MessageResponse],
    dependencies=[Depends(require_permission("user:delete"))],
)
async def delete_user(
    user_id: uuid.UUID, actor: CurrentUserDep, service: UserServiceDep
) -> Envelope[MessageResponse]:
    await service.delete_user(user_id, actor)
    return Envelope(data=MessageResponse(message="User deactivated."))
