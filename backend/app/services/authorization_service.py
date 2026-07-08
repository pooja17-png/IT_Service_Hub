"""
Authorization service — the single source of truth for RBAC decisions.

Centralizing the "may this user do X?" logic here (rather than scattering role
string checks across endpoints) means the enforcement rule exists in exactly one
place. Endpoints declare *what* they require via dependencies
(``require_permission(...)`` / ``require_role(...)``); this service decides.

Checks operate on the in-memory ``User`` (whose roles/permissions are eager-
loaded), so the common path needs no extra database query. Superusers implicitly
pass every check.
"""

from __future__ import annotations

from app.core.errors import PermissionDeniedError
from app.models.user import User


class AuthorizationService:
    @staticmethod
    def has_permission(user: User, permission_code: str) -> bool:
        return user.has_permission(permission_code)

    @staticmethod
    def has_any_permission(user: User, permission_codes: list[str]) -> bool:
        return user.is_superuser or any(user.has_permission(c) for c in permission_codes)

    @staticmethod
    def has_all_permissions(user: User, permission_codes: list[str]) -> bool:
        return user.is_superuser or all(user.has_permission(c) for c in permission_codes)

    @staticmethod
    def has_role(user: User, role_code: str) -> bool:
        return user.is_superuser or user.has_role(role_code)

    @staticmethod
    def require_permission(user: User, permission_code: str) -> None:
        if not AuthorizationService.has_permission(user, permission_code):
            raise PermissionDeniedError(
                f"Missing required permission: '{permission_code}'."
            )

    @staticmethod
    def require_role(user: User, role_code: str) -> None:
        if not AuthorizationService.has_role(user, role_code):
            raise PermissionDeniedError(f"Requires role: '{role_code}'.")
