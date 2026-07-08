"""
Database package: declarative base, mixins, engine, and session management.

Public surface:

    from app.db import Base, get_session

Models import ``Base`` and the mixins from here; API/service code depends on
``get_session`` (the request-scoped ``AsyncSession`` provider).
"""

from app.db.base_class import (
    Base,
    ContentLifecycleMixin,
    ContentStatus,
    JSONColumn,
    SoftDeleteMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)
from app.db.session import (
    dispose_engine,
    get_engine,
    get_session,
    get_sessionmaker,
)

__all__ = [
    "Base",
    "UUIDPrimaryKeyMixin",
    "TimestampMixin",
    "SoftDeleteMixin",
    "ContentLifecycleMixin",
    "ContentStatus",
    "JSONColumn",
    "get_engine",
    "get_sessionmaker",
    "get_session",
    "dispose_engine",
]
