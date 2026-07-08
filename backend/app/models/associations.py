"""
Association (join) tables for the many-to-many RBAC relationships.

Kept in a dedicated module (rather than inside a model file) so both sides of
each relationship can import them without creating a circular import, and so the
join tables stay lightweight (no surrogate id, no timestamps — just the FK pair
that forms the composite primary key).
"""

from __future__ import annotations

from sqlalchemy import Column, ForeignKey, Table

from app.db.base_class import Base

# user  <->  role   (a user has many roles; a role is held by many users)
user_roles = Table(
    "user_roles",
    Base.metadata,
    Column(
        "user_id",
        ForeignKey("user.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "role_id",
        ForeignKey("role.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)

# role  <->  permission   (a role grants many permissions; a permission belongs
# to many roles)
role_permissions = Table(
    "role_permissions",
    Base.metadata,
    Column(
        "role_id",
        ForeignKey("role.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "permission_id",
        ForeignKey("permission.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)
