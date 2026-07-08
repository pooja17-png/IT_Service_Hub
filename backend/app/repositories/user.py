"""User repository — user lookups and existence checks."""

from __future__ import annotations

from sqlalchemy import func, select

from app.models.user import User
from app.repositories.base import BaseRepository


class UserRepository(BaseRepository[User]):
    model = User

    searchable_fields = ("email", "full_name")
    sortable_fields = ("email", "full_name", "created_at", "status")
    filterable_fields = ("status", "is_superuser")
    default_sort_field = "created_at"

    async def get_by_email(self, email: str) -> User | None:
        """Case-insensitive email lookup (emails are unique, case-folded)."""
        stmt = self._base_select().where(func.lower(User.email) == email.lower())
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def email_exists(self, email: str) -> bool:
        stmt = select(func.count()).select_from(User).where(
            func.lower(User.email) == email.lower()
        )
        result = await self.session.execute(stmt)
        return int(result.scalar_one()) > 0
