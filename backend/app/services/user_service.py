"""
User service — user lifecycle operations orchestrated over repositories.

Sprint 9 scope is the foundation: create a user (with password-policy
enforcement and role assignment) and read a user. Full admin CRUD is a later
sprint, but ``create_user`` already exists because seeding and bootstrapping the
first admin depend on it, and because it exercises the whole stack end-to-end.
"""

from __future__ import annotations

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError, NotFoundError, ValidationAppError
from app.core.security.password import (
    PasswordPolicyError,
    hash_password,
    validate_password_policy,
)
from app.models.audit_log import AuditAction
from app.models.user import User
from app.repositories.query import ListQuery
from app.repositories.rbac import RoleRepository
from app.repositories.user import UserRepository
from app.schemas.common import ErrorDetail
from app.schemas.user import UserCreate, UserUpdate
from app.services.audit_service import AuditService


class UserService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session
        self._users = UserRepository(session)
        self._roles = RoleRepository(session)
        self._audit = AuditService(session)

    async def get_by_id(self, user_id: uuid.UUID) -> User:
        user = await self._users.get(user_id)
        if user is None:
            raise NotFoundError("User not found.")
        return user

    async def get_by_id_or_none(self, user_id: uuid.UUID) -> User | None:
        """Non-raising lookup — used on the auth path where a missing user is a
        401, not a 404."""
        return await self._users.get(user_id)

    async def get_by_email(self, email: str) -> User | None:
        return await self._users.get_by_email(email)

    async def create_user(self, payload: UserCreate) -> User:
        """
        Provision a new user: enforce password policy, ensure email uniqueness,
        hash the password, and attach requested roles.
        """
        if await self._users.email_exists(payload.email):
            raise ConflictError("A user with this email already exists.")

        try:
            validate_password_policy(payload.password)
        except PasswordPolicyError as exc:
            raise ValidationAppError(
                "Password does not meet the policy.",
                details=[ErrorDetail(field="password", message=r) for r in exc.reasons],
            ) from exc

        user = User(
            email=payload.email.lower(),
            full_name=payload.full_name,
            hashed_password=hash_password(payload.password),
        )

        if payload.role_codes:
            user.roles = await self._resolve_roles(payload.role_codes)

        created = await self._users.add(user)
        await self._audit.log(
            AuditAction.USER_CREATED,
            target_type="user",
            target_id=str(created.id),
            metadata={"email": created.email},
        )
        return created

    # --- admin CRUD ---------------------------------------------------------
    async def list_users(self, query: ListQuery) -> tuple[list[User], int]:
        """Paginated, filterable, searchable admin user list."""
        return await self._users.paginate(query)

    async def update_user(
        self, user_id: uuid.UUID, payload: UserUpdate, actor: User
    ) -> User:
        """Admin edit: profile, status, and role assignment."""
        user = await self.get_by_id(user_id)
        data = payload.model_dump(exclude_unset=True)

        if "full_name" in data:
            user.full_name = data["full_name"]
        if "status" in data and data["status"] is not None:
            user.status = data["status"]
        if "role_codes" in data and data["role_codes"] is not None:
            user.roles = await self._resolve_roles(data["role_codes"])
            await self._audit.log(
                AuditAction.ROLE_CHANGED,
                actor_id=actor.id,
                actor_label=actor.email,
                target_type="user",
                target_id=str(user.id),
                metadata={"roles": sorted(user.role_codes)},
            )

        updated = await self._users.update(user)
        await self._audit.log(
            AuditAction.USER_UPDATED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type="user",
            target_id=str(updated.id),
        )
        return updated

    async def delete_user(self, user_id: uuid.UUID, actor: User) -> None:
        """Soft-delete (deactivate) a user account."""
        user = await self.get_by_id(user_id)
        await self._users.delete(user)
        await self._audit.log(
            AuditAction.USER_DELETED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type="user",
            target_id=str(user_id),
        )

    async def _resolve_roles(self, role_codes: list[str]):
        roles = await self._roles.get_by_codes(role_codes)
        found = {r.code for r in roles}
        missing = set(role_codes) - found
        if missing:
            raise ValidationAppError(
                "One or more roles do not exist.",
                details=[ErrorDetail(field="role_codes", message=c) for c in sorted(missing)],
            )
        return roles
