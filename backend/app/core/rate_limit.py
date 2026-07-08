"""
Rate-limiting structure — a pluggable limiter behind a stable interface.

The blueprint asks for a "rate limiting structure", not a specific backend. So
this defines an abstract :class:`RateLimiter` and ships an in-memory
:class:`InMemoryRateLimiter` (a fixed-window counter) suitable for a single
process / development. A distributed backend (e.g. Redis) can be added later as
another :class:`RateLimiter` implementation and selected via configuration —
**no call site changes**, which is exactly the extensibility mandate.

Limits themselves come from ``settings.security`` (enabled flag + per-minute
budget), so operators tune throttling without code changes.
"""

from __future__ import annotations

import threading
import time
from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass(frozen=True)
class RateLimitResult:
    """Outcome of a limiter check."""

    allowed: bool
    limit: int
    remaining: int
    retry_after_seconds: int


class RateLimiter(ABC):
    """Interface every rate-limiter backend implements."""

    @abstractmethod
    def check(self, key: str, *, limit: int, window_seconds: int) -> RateLimitResult:
        """Register a hit for ``key`` and report whether it is within budget."""
        raise NotImplementedError


class InMemoryRateLimiter(RateLimiter):
    """
    Process-local fixed-window limiter.

    Adequate for a single instance / local development. Not shared across
    processes — swap in a Redis-backed limiter for horizontal deployments. Thread
    -safe via a simple lock; state is a ``{key: (window_start, count)}`` map.
    """

    def __init__(self) -> None:
        self._buckets: dict[str, tuple[float, int]] = {}
        self._lock = threading.Lock()

    def check(self, key: str, *, limit: int, window_seconds: int) -> RateLimitResult:
        now = time.monotonic()
        with self._lock:
            window_start, count = self._buckets.get(key, (now, 0))

            # Window elapsed → reset.
            if now - window_start >= window_seconds:
                window_start, count = now, 0

            count += 1
            self._buckets[key] = (window_start, count)

            remaining = max(0, limit - count)
            retry_after = int(window_seconds - (now - window_start)) if count > limit else 0
            return RateLimitResult(
                allowed=count <= limit,
                limit=limit,
                remaining=remaining,
                retry_after_seconds=max(0, retry_after),
            )


# Process-wide default limiter. A factory (selected by config) can replace this
# when a distributed backend is introduced.
default_rate_limiter: RateLimiter = InMemoryRateLimiter()
