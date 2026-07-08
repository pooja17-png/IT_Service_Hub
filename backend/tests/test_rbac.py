"""Tests for RBAC resolution and authorization guards."""

from __future__ import annotations

import pytest

from app.core.errors import PermissionDeniedError
from app.models.permission import Permission
from app.models.role import Role
from app.models.user import User
from app.services.authorization_service import AuthorizationService


def _user_with(permissions: list[str], *, superuser: bool = False) -> User:
    role = Role(
        code="r",
        name="R",
        permissions=[Permission(code=c, name=c, resource=c.split(":")[0]) for c in permissions],
    )
    return User(email="x@y.z", full_name="X", is_superuser=superuser, roles=[role])


def test_permission_resolution_through_roles():
    user = _user_with(["user:read", "user:create"])
    assert user.has_permission("user:read")
    assert not user.has_permission("user:delete")
    assert user.permission_codes == {"user:read", "user:create"}


def test_superuser_has_every_permission():
    user = _user_with([], superuser=True)
    assert user.has_permission("anything:at:all")


def test_require_permission_raises_when_missing():
    user = _user_with(["user:read"])
    AuthorizationService.require_permission(user, "user:read")  # ok
    with pytest.raises(PermissionDeniedError):
        AuthorizationService.require_permission(user, "user:delete")


def test_has_any_and_all():
    user = _user_with(["a:x", "b:y"])
    assert AuthorizationService.has_any_permission(user, ["a:x", "z:z"])
    assert not AuthorizationService.has_any_permission(user, ["z:z"])
    assert AuthorizationService.has_all_permissions(user, ["a:x", "b:y"])
    assert not AuthorizationService.has_all_permissions(user, ["a:x", "z:z"])
