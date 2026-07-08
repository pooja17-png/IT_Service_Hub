"""Tests for the in-memory rate limiter structure."""

from __future__ import annotations

from app.core.rate_limit import InMemoryRateLimiter


def test_allows_within_budget_then_blocks():
    limiter = InMemoryRateLimiter()
    results = [limiter.check("k", limit=3, window_seconds=60) for _ in range(4)]

    assert [r.allowed for r in results] == [True, True, True, False]
    assert results[-1].remaining == 0
    assert results[-1].retry_after_seconds >= 0


def test_keys_are_isolated():
    limiter = InMemoryRateLimiter()
    a = limiter.check("a", limit=1, window_seconds=60)
    b = limiter.check("b", limit=1, window_seconds=60)
    assert a.allowed and b.allowed  # different keys don't share a budget
