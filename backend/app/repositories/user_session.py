"""User-session repository — active-session queries and termination."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import update

from app.models.user_session import UserSession
from app.repositories.base import BaseRepository


class UserSessionRepository(BaseRepository[UserSession]):
    model = UserSession

    async def end_session(self, session_row: UserSession) -> None:
        session_row.ended_at = datetime.now(tz=timezone.utc)
        await self.session.flush()

    async def end_all_for_user(self, user_id: uuid.UUID) -> int:
        stmt = (
            update(UserSession)
            .where(UserSession.user_id == user_id, UserSession.ended_at.is_(None))
            .values(ended_at=datetime.now(tz=timezone.utc))
        )
        result = await self.session.execute(stmt)
        return result.rowcount or 0
