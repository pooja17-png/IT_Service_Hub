"""
Audit log model — the immutable trail of security- and content-relevant events.

The blueprint requires audit logging of admin actions (FR-X2) and an immutable
audit of admin/content changes (Section 24). This model is the write-once record
behind that requirement. Sprint 9 wires the authentication events; later sprints
emit content/role/AI events through the **same** table and service — the schema
is deliberately generic so no future event type needs a migration.

Design:

* **Append-only by policy.** Rows are never updated or deleted by application
  code; the audit service only inserts. (Retention/immutability at the storage
  layer is a deployment concern noted in the docs.)
* **Actor may be null.** Failed logins and system-originated events have no
  authenticated actor; ``actor_id`` is nullable and ``actor_label`` preserves a
  human-readable descriptor even if the user is later deleted.
* **Generic target + JSON metadata.** ``target_type``/``target_id`` identify
  what was acted on; ``metadata_`` carries event-specific context without
  schema churn.
"""

from __future__ import annotations

import enum
import uuid
from typing import Any

from sqlalchemy import Enum, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.types import JSON

from app.db.base_class import Base, TimestampMixin, UUIDPrimaryKeyMixin

# Use JSONB on Postgres (indexable, efficient) and fall back to generic JSON on
# other backends (e.g. SQLite in tests) so the model is portable.
JSONColumn = JSON().with_variant(JSONB(), "postgresql")


class AuditAction(str, enum.Enum):
    """Auditable event types.

    Sprint 9 emits the auth events; the content/role/AI values are declared now
    so future sprints record through the same enum and table without a schema
    change (the extensibility mandate).
    """

    # --- Authentication (Sprint 9) ---
    LOGIN_SUCCEEDED = "login.succeeded"
    LOGIN_FAILED = "login.failed"
    LOGOUT = "logout"
    TOKEN_REFRESHED = "token.refreshed"
    TOKEN_REUSE_DETECTED = "token.reuse_detected"

    # --- User & access management (wired as those modules land) ---
    USER_CREATED = "user.created"
    USER_UPDATED = "user.updated"
    USER_DELETED = "user.deleted"
    ROLE_ASSIGNED = "role.assigned"
    ROLE_REVOKED = "role.revoked"
    ROLE_CHANGED = "role.changed"

    # --- Content governance ---
    CONTENT_CREATED = "content.created"
    CONTENT_UPDATED = "content.updated"
    CONTENT_DELETED = "content.deleted"
    CONTENT_PUBLISHED = "content.published"
    CONTENT_ARCHIVED = "content.archived"
    CONTENT_RESTORED = "content.restored"

    # --- Taxonomy (categories & tags) ---
    CATEGORY_CREATED = "category.created"
    CATEGORY_UPDATED = "category.updated"
    CATEGORY_DELETED = "category.deleted"
    TAG_CREATED = "tag.created"
    TAG_DELETED = "tag.deleted"

    # --- Feedback ---
    FEEDBACK_SUBMITTED = "feedback.submitted"
    FEEDBACK_RESOLVED = "feedback.resolved"

    # --- AI (future sprints) ---
    AI_REQUEST = "ai.request"


class AuditOutcome(str, enum.Enum):
    """Whether the audited action succeeded or failed."""

    SUCCESS = "success"
    FAILURE = "failure"


class AuditLog(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A single append-only audit record."""

    action: Mapped[AuditAction] = mapped_column(
        Enum(AuditAction, native_enum=False, length=50), index=True, nullable=False
    )
    outcome: Mapped[AuditOutcome] = mapped_column(
        Enum(AuditOutcome, native_enum=False, length=20),
        default=AuditOutcome.SUCCESS,
        nullable=False,
    )

    # Actor (nullable for anonymous/failed/system events).
    actor_id: Mapped[uuid.UUID | None] = mapped_column(index=True, nullable=True)
    actor_label: Mapped[str | None] = mapped_column(String(320), nullable=True)

    # What was acted upon (generic, so any module can reuse it).
    target_type: Mapped[str | None] = mapped_column(String(50), index=True, nullable=True)
    target_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    # Request context for forensics.
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(String(255), nullable=True)
    request_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    # Event-specific structured detail (no schema change for new fields).
    # Attribute is `metadata_` because `metadata` is reserved on declarative
    # classes; the DB column is plain `metadata`.
    metadata_: Mapped[dict[str, Any] | None] = mapped_column(
        "metadata", JSONColumn, nullable=True
    )

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<AuditLog {self.action.value} outcome={self.outcome.value}>"
