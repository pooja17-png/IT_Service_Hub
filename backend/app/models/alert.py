"""
IT Alert model.

An IT alert is a governed knowledge unit (FR-U7, FR-AD6) that additionally
carries operational semantics: a **severity** (info/warning/critical), an
**audience/scope**, an **active window** (start/expiry), a **kind** (incident,
maintenance, change, announcement), and an operational **status**. It shares the
publishing lifecycle so alerts are drafted, published, and archived like any
content — and, once published, become AI-aware and searchable alongside the rest
of the corpus.
"""

from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Column,
    DateTime,
    Enum,
    ForeignKey,
    String,
    Table,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import (
    Base,
    ContentLifecycleMixin,
    JSONColumn,
    SoftDeleteMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)

if TYPE_CHECKING:
    from app.models.taxonomy import Category, Tag


class AlertSeverity(str, enum.Enum):
    """Alert severity (icon + label in UI, never color alone — §27)."""

    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class AlertKind(str, enum.Enum):
    """Which notification-center lane the alert belongs to."""

    INCIDENT = "incident"
    MAINTENANCE = "maintenance"
    CHANGE = "change"
    ANNOUNCEMENT = "announcement"


class AlertOpStatus(str, enum.Enum):
    """Operational lifecycle of the alert (distinct from publish status)."""

    INVESTIGATING = "investigating"
    IDENTIFIED = "identified"
    MONITORING = "monitoring"
    RESOLVED = "resolved"
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in-progress"
    COMPLETED = "completed"
    PLANNED = "planned"


alert_tags = Table(
    "alert_tags",
    Base.metadata,
    Column(
        "alert_id",
        ForeignKey("it_alert.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column("tag_id", ForeignKey("tag.id", ondelete="CASCADE"), primary_key=True),
)


class ITAlert(
    UUIDPrimaryKeyMixin,
    TimestampMixin,
    SoftDeleteMixin,
    ContentLifecycleMixin,
    Base,
):
    """A governed, operationally-scoped IT alert."""

    # Explicit table name: the CamelCase→snake derivation would render the
    # acronym as ``i_t_alert``; pin the clean ``it_alert`` the join tables/FKs use.
    __tablename__ = "it_alert"

    title: Mapped[str] = mapped_column(String(300), index=True, nullable=False)
    summary: Mapped[str] = mapped_column(String(1000), nullable=False, default="")
    body: Mapped[str] = mapped_column(Text, nullable=False, default="")

    severity: Mapped[AlertSeverity] = mapped_column(
        Enum(AlertSeverity, native_enum=False, length=20),
        default=AlertSeverity.INFO,
        nullable=False,
        index=True,
    )
    kind: Mapped[AlertKind] = mapped_column(
        Enum(AlertKind, native_enum=False, length=20),
        default=AlertKind.ANNOUNCEMENT,
        nullable=False,
    )
    op_status: Mapped[AlertOpStatus] = mapped_column(
        Enum(AlertOpStatus, native_enum=False, length=20),
        default=AlertOpStatus.INVESTIGATING,
        nullable=False,
    )

    audience: Mapped[str | None] = mapped_column(String(200), nullable=True)
    affected_systems: Mapped[list[str] | None] = mapped_column(JSONColumn, nullable=True)
    maintenance_window: Mapped[str | None] = mapped_column(String(200), nullable=True)

    active_from: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    active_until: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    owner_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("user.id", ondelete="SET NULL"), index=True, nullable=True
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("category.id", ondelete="SET NULL"), index=True, nullable=True
    )
    category: Mapped[Category | None] = relationship(lazy="selectin")
    tags: Mapped[list[Tag]] = relationship(secondary=alert_tags, lazy="selectin")

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<ITAlert {self.title!r} severity={self.severity.value}>"
