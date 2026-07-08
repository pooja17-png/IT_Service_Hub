"""
Generic async repository.

The repository layer is the ONLY place that talks to the ORM/session. Services
depend on repositories, not on SQLAlchemy — so persistence can evolve (queries,
indexes, even the store) without touching business logic (Dependency Inversion).

:class:`BaseRepository` provides the common CRUD surface generically over any
model; concrete repositories subclass it and add domain-specific queries. It is
soft-delete aware: models carrying ``deleted_at`` are filtered out of reads by
default.

Beyond raw CRUD, the base repository offers a single, declarative
:meth:`paginate` primitive that composes the four list concerns every business
module needs — **filtering**, **searching**, **sorting**, and **pagination** —
from small, safe building blocks (see :class:`app.repositories.query`). Concrete
repositories declare the columns that are filterable / searchable / sortable and
inherit consistent, injection-safe list behaviour for free.

Repositories intentionally **do not commit** — the request-scoped session
(``get_session``) owns the transaction boundary. Repositories ``flush`` when they
need the database to populate defaults (e.g. server-side timestamps) before
returning an object.
"""

from __future__ import annotations

import uuid
from collections.abc import Sequence
from typing import Any, Generic, TypeVar

from sqlalchemy import Select, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import ColumnElement

from app.db.base_class import Base, SoftDeleteMixin
from app.repositories.query import ListQuery, SortDirection

ModelT = TypeVar("ModelT", bound=Base)


class BaseRepository(Generic[ModelT]):
    """Common async CRUD operations for a single model type."""

    model: type[ModelT]

    # --- list contract (overridden by concrete repositories) ----------------
    #: Attribute names on the model that ``?search=`` matches (case-insensitive,
    #: OR-ed together). Empty means the model is not free-text searchable.
    searchable_fields: tuple[str, ...] = ()
    #: Attribute names a caller may sort by. The first entry is the default sort.
    sortable_fields: tuple[str, ...] = ("created_at",)
    #: Attribute names a caller may filter by exact-match (``field=value``).
    filterable_fields: tuple[str, ...] = ()
    #: Fallback ordering column when none is requested / valid.
    default_sort_field: str = "created_at"
    default_sort_direction: SortDirection = SortDirection.DESC

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    # --- internal helpers ---------------------------------------------------
    def _base_select(self, *, include_deleted: bool = False) -> Select[tuple[ModelT]]:
        stmt = select(self.model)
        if not include_deleted and issubclass(self.model, SoftDeleteMixin):
            stmt = stmt.where(self.model.deleted_at.is_(None))
        return stmt

    def _column(self, field: str) -> ColumnElement[Any]:
        """Resolve a whitelisted attribute name to its ORM column, safely."""
        return getattr(self.model, field)

    def _apply_filters(
        self, stmt: Select[tuple[ModelT]], filters: dict[str, Any]
    ) -> Select[tuple[ModelT]]:
        """Exact-match filters, restricted to the declared whitelist.

        Only keys in :attr:`filterable_fields` are honoured; unknown keys are
        ignored rather than trusted, so a caller can never filter on an arbitrary
        column. ``None`` values are skipped so optional query params don't
        accidentally match ``IS NULL``.
        """
        for field, value in filters.items():
            if field not in self.filterable_fields or value is None:
                continue
            column = self._column(field)
            if isinstance(value, list | tuple | set):
                stmt = stmt.where(column.in_(list(value)))
            else:
                stmt = stmt.where(column == value)
        return stmt

    def _apply_search(
        self, stmt: Select[tuple[ModelT]], term: str | None
    ) -> Select[tuple[ModelT]]:
        """Case-insensitive OR-ed ``ILIKE`` across :attr:`searchable_fields`.

        This is deliberately a simple, portable substring match — it is the
        lexical baseline the unified search builds on and that a future AI
        semantic ranker augments (never replaces, so search always degrades
        gracefully).
        """
        term = (term or "").strip()
        if not term or not self.searchable_fields:
            return stmt
        pattern = f"%{term}%"
        clauses = [self._column(f).ilike(pattern) for f in self.searchable_fields]
        return stmt.where(or_(*clauses))

    def _apply_sort(
        self,
        stmt: Select[tuple[ModelT]],
        sort_by: str | None,
        direction: SortDirection | None,
    ) -> Select[tuple[ModelT]]:
        """Order by a whitelisted column, defaulting safely.

        An unknown / non-sortable ``sort_by`` falls back to the default column
        rather than raising, so a bad query param degrades instead of 500-ing.
        The primary key is appended as a tiebreaker for stable pagination.
        """
        field = sort_by if sort_by in self.sortable_fields else self.default_sort_field
        column = self._column(field)
        resolved = direction or self.default_sort_direction
        ordered = column.desc() if resolved is SortDirection.DESC else column.asc()
        return stmt.order_by(ordered, self.model.id)

    # --- reads --------------------------------------------------------------
    async def get(
        self, entity_id: uuid.UUID, *, include_deleted: bool = False
    ) -> ModelT | None:
        stmt = self._base_select(include_deleted=include_deleted).where(
            self.model.id == entity_id
        )
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by(self, **filters: Any) -> ModelT | None:
        stmt = self._base_select()
        for field, value in filters.items():
            stmt = stmt.where(getattr(self.model, field) == value)
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def list(
        self,
        *,
        offset: int = 0,
        limit: int = 100,
        include_deleted: bool = False,
    ) -> list[ModelT]:
        stmt = (
            self._base_select(include_deleted=include_deleted)
            .offset(offset)
            .limit(limit)
        )
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def count(self, *, include_deleted: bool = False) -> int:
        # Build the count off an explicit ``select_from(model)`` rather than
        # ``select(model).with_only_columns(func.count())``. The latter drops the
        # FROM clause entirely for models with no WHERE predicate (e.g. those
        # without a soft-delete filter), yielding a table-less ``SELECT count(*)``
        # that returns 1 instead of the row count. Anchoring the FROM to the model
        # and re-applying the soft-delete predicate keeps the count correct for
        # every model.
        stmt = select(func.count()).select_from(self.model)
        if not include_deleted and issubclass(self.model, SoftDeleteMixin):
            stmt = stmt.where(self.model.deleted_at.is_(None))
        result = await self.session.execute(stmt)
        return int(result.scalar_one())

    # --- list + count in one declarative call -------------------------------
    async def paginate(
        self,
        query: ListQuery,
        *,
        extra_filters: Sequence[ColumnElement[bool]] | None = None,
        include_deleted: bool = False,
    ) -> tuple[list[ModelT], int]:
        """Return ``(items, total)`` for a filtered/searched/sorted page.

        ``query`` carries the request's pagination, search, sort, and exact-match
        filters (already whitelisted by the caller). ``extra_filters`` lets a
        concrete repository inject domain conditions the generic contract can't
        express declaratively (e.g. "status IN (published)", "owned by user X")
        without re-implementing pagination.

        ``total`` is computed against the same predicate set (minus ordering /
        limit) so the page metadata is correct.
        """
        stmt = self._base_select(include_deleted=include_deleted)
        stmt = self._apply_filters(stmt, query.filters)
        stmt = self._apply_search(stmt, query.search)
        for condition in extra_filters or ():
            stmt = stmt.where(condition)

        count_stmt = stmt.with_only_columns(func.count()).order_by(None)
        total = int((await self.session.execute(count_stmt)).scalar_one())

        stmt = self._apply_sort(stmt, query.sort_by, query.sort_direction)
        stmt = stmt.offset(query.offset).limit(query.limit)
        rows = (await self.session.execute(stmt)).scalars().all()
        return list(rows), total

    # --- writes -------------------------------------------------------------
    async def add(self, entity: ModelT) -> ModelT:
        """Persist a new entity and flush so DB-side defaults are populated."""
        self.session.add(entity)
        await self.session.flush()
        await self.session.refresh(entity)
        return entity

    async def update(self, entity: ModelT) -> ModelT:
        """Flush pending mutations on a tracked entity and refresh it."""
        await self.session.flush()
        await self.session.refresh(entity)
        return entity

    async def delete(self, entity: ModelT) -> None:
        """Soft-delete if the model supports it; otherwise hard-delete."""
        if isinstance(entity, SoftDeleteMixin):
            entity.deleted_at = func.now()  # type: ignore[assignment]
            await self.session.flush()
        else:
            await self.session.delete(entity)
            await self.session.flush()

    async def restore(self, entity: ModelT) -> ModelT:
        """Reverse a soft-delete (no-op on models without the mixin)."""
        if isinstance(entity, SoftDeleteMixin):
            entity.deleted_at = None
            await self.session.flush()
            await self.session.refresh(entity)
        return entity
