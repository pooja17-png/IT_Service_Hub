"""
Unified search service.

Searches the **published** corpus across all four content types (articles,
videos, newsletters, alerts) plus video transcripts, and returns one homogeneous
list of :class:`SearchHit`. It also records the search (history + activity +
analytics) so the closed feedback loop and gap analysis get their signal.

**AI-semantic-ready by design.** Retrieval is factored into two stages:

1. *Candidate retrieval* — today a lexical ``ILIKE`` across each type's
   searchable fields (always available, degrades gracefully).
2. *Ranking* — :meth:`_rank`, currently a simple lexical score.

A future semantic search replaces stage 1 with a vector similarity query and
stage 2 with embedding similarity, **without changing the endpoint, the request,
or the response contract** — ``mode`` on the response tells clients which
retrieval path produced the hits. The seams (``candidate limit``, per-type
retrieval, a single ranking function) are the extension points.
"""

from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.base_class import ContentStatus
from app.models.activity import ActivityType
from app.models.search_history import SearchHistory
from app.models.user import User
from app.repositories.alert import ITAlertRepository
from app.repositories.knowledge import KnowledgeArticleRepository
from app.repositories.newsletter import NewsletterRepository
from app.repositories.query import ListQuery
from app.repositories.search_history import SearchHistoryRepository
from app.repositories.video import TrainingVideoRepository
from app.schemas.search import SearchHit, SearchResults
from app.services.tracking_service import TrackingService

# Per-type candidate cap before ranking — keeps the fan-out bounded regardless of
# corpus size. A semantic backend would apply its own top-k here instead.
_CANDIDATES_PER_TYPE = 25

# Which content types the unified search spans, and how each maps to a hit.
_ALL_TYPES = ("article", "video", "newsletter", "alert")


class SearchService:
    def __init__(self, session: AsyncSession) -> None:
        self._articles = KnowledgeArticleRepository(session)
        self._videos = TrainingVideoRepository(session)
        self._newsletters = NewsletterRepository(session)
        self._alerts = ITAlertRepository(session)
        self._history = SearchHistoryRepository(session)
        self._tracking = TrackingService(session)

    # --- ranking (the AI-swappable seam) ------------------------------------
    @staticmethod
    def _rank(query: str, title: str, summary: str) -> float:
        """Lexical relevance score in [0, 1].

        Intentionally simple and transparent: exact title match > title contains
        > summary contains. A semantic ranker replaces this with cosine
        similarity over embeddings — same signature, same call site.
        """
        q = query.lower().strip()
        t = title.lower()
        s = summary.lower()
        if not q:
            return 0.0
        if q == t:
            return 1.0
        score = 0.0
        if q in t:
            score += 0.7
        if q in s:
            score += 0.3
        # Token overlap bonus so multi-word queries still rank sensibly.
        tokens = [tok for tok in q.split() if tok]
        if tokens:
            hits = sum(1 for tok in tokens if tok in t or tok in s)
            score += 0.3 * (hits / len(tokens))
        return min(score, 0.99)

    async def _candidates(self, query: str, scope: str | None) -> list[SearchHit]:
        term = query.strip()
        hits: list[SearchHit] = []
        types = (scope,) if scope in _ALL_TYPES else _ALL_TYPES

        list_query = ListQuery(search=term, limit=_CANDIDATES_PER_TYPE)
        published = {"status": ContentStatus.PUBLISHED}

        if "article" in types:
            rows, _ = await self._articles.paginate(list_query.with_filters(**published))
            hits += [self._article_hit(a) for a in rows]
        if "video" in types:
            rows, _ = await self._videos.paginate(list_query.with_filters(**published))
            hits += [self._video_hit(v) for v in rows]
            # Also search inside transcripts (published videos only).
            for vid_id, start, text in await self._videos.search_transcripts(
                term, limit=_CANDIDATES_PER_TYPE
            ):
                video = await self._videos.get(vid_id)
                if video and video.is_published:
                    hit = self._video_hit(video)
                    hit.highlight = f"[{start}s] {text}"
                    hits.append(hit)
        if "newsletter" in types:
            rows, _ = await self._newsletters.paginate(list_query.with_filters(**published))
            hits += [self._newsletter_hit(n) for n in rows]
        if "alert" in types:
            rows, _ = await self._alerts.paginate(list_query.with_filters(**published))
            hits += [self._alert_hit(a) for a in rows]
        return hits

    async def search(
        self, query: str, *, scope: str | None, user: User | None
    ) -> SearchResults:
        """Run the unified search and record the query for analytics."""
        hits = await self._candidates(query, scope)

        # De-dupe (a transcript hit + a title hit for the same video) keeping the
        # highest-scored / most-specific entry, then rank.
        for hit in hits:
            hit.score = max(hit.score, self._rank(query, hit.title, hit.summary))
        deduped: dict[str, SearchHit] = {}
        for hit in hits:
            key = f"{hit.type}:{hit.id}"
            current = deduped.get(key)
            if current is None or hit.score > current.score:
                deduped[key] = hit
        ranked = sorted(deduped.values(), key=lambda h: h.score, reverse=True)

        if user is not None:
            await self._record_search(query, scope, len(ranked), user)

        return SearchResults(
            query=query, total=len(ranked), hits=ranked, mode="lexical"
        )

    async def _record_search(
        self, query: str, scope: str | None, count: int, user: User
    ) -> None:
        await self._history.add(
            SearchHistory(
                user_id=user.id,
                query=query,
                scope=scope,
                result_count=count,
                had_results=count > 0,
            )
        )
        await self._tracking.record_activity(
            user.id,
            ActivityType.SEARCH,
            label=query,
            context={"scope": scope, "results": count},
        )

    async def history_for_user(
        self, user: User, query: ListQuery
    ) -> tuple[list[SearchHistory], int]:
        return await self._history.paginate(query.with_filters(user_id=user.id))

    # --- hit projections ----------------------------------------------------
    @staticmethod
    def _article_hit(a) -> SearchHit:
        return SearchHit(
            id=a.id,
            type="article",
            title=a.title,
            summary=a.summary,
            category=a.category.slug if a.category else None,
            updated_at=a.updated_at,
        )

    @staticmethod
    def _video_hit(v) -> SearchHit:
        return SearchHit(
            id=v.id,
            type="video",
            title=v.title,
            summary=v.summary,
            category=v.category.slug if v.category else None,
            updated_at=v.updated_at,
        )

    @staticmethod
    def _newsletter_hit(n) -> SearchHit:
        return SearchHit(
            id=n.id,
            type="newsletter",
            title=n.title,
            summary=n.summary,
            category=n.category.slug if n.category else None,
            updated_at=n.updated_at,
        )

    @staticmethod
    def _alert_hit(a) -> SearchHit:
        return SearchHit(
            id=a.id,
            type="alert",
            title=a.title,
            summary=a.summary,
            category=a.category.slug if a.category else None,
            updated_at=a.updated_at,
        )
