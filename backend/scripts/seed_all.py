"""One-shot demo seeder — content + user roster, against a running server.

This is the single entry point to populate a *live* server with everything an
executive demo needs:

  1. knowledge articles, videos, newsletters, alerts, taxonomy  (seed_demo)
  2. a realistic enterprise user roster                          (seed_users)
  3. an AI vector reindex                                        (seed_demo)

It assumes the schema is migrated and the admin account exists (the RBAC seed,
``python -m app.db.seed`` with ``SEED_ADMIN_*`` set, has already run). The
``demo.ps1`` / ``demo.sh`` helpers at the repo root chain migration → RBAC seed →
server start → this script for a truly one-command bring-up.

Each sub-seeder is idempotent, so re-running is always safe.

    d:\\IT_Service_Hub\\backend\\.venv\\Scripts\\python.exe scripts/seed_all.py
"""

from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import seed_demo  # noqa: E402
import seed_users  # noqa: E402
from seed_demo import ApiError, api_raw, login  # noqa: E402

# A realistic spread of platform analytics events so the admin "Live event
# summary" reads like a used product rather than an empty table. Counts are
# proportional to how often each action actually happens in a self-service portal
# (searches and article views dominate; ticket-avoidance is rarer but valuable).
EVENT_MIX: list[tuple[str, int]] = [
    ("search_performed", 14),
    ("article_viewed", 12),
    ("ai_question_asked", 9),
    ("video_played", 6),
    ("alert_viewed", 5),
    ("newsletter_opened", 4),
    ("bookmark_added", 3),
    ("ticket_avoided", 3),
    ("software_requested", 2),
]


def seed_events(token: str) -> int:
    """Emit a batch of analytics events so the summary rollup is populated.

    Temporarily drops the inter-request delay: these are tiny writes and the
    demo store starts empty, so there is no rate-limit pressure to respect.
    """
    saved_delay = seed_demo.REQUEST_DELAY
    seed_demo.REQUEST_DELAY = 0.0
    total = 0
    try:
        for name, count in EVENT_MIX:
            for _ in range(count):
                status, _data = api_raw(
                    "POST", "/analytics/events", token, {"name": name}
                )
                if status in (200, 201):
                    total += 1
    finally:
        seed_demo.REQUEST_DELAY = saved_delay
    print(f"  events: {total} emitted across {len(EVENT_MIX)} types")
    return total


def main() -> int:
    print("=" * 60)
    print("IT SERVICE HUB — FULL DEMO SEED")
    print("=" * 60)

    try:
        token = login()
    except ApiError as exc:
        print(f"\nLogin failed: {exc}", file=sys.stderr)
        print(
            "The server must be running and the admin account seeded first.\n"
            "Run:  SEED_ADMIN_EMAIL=admin@itservicehub.dev "
            "SEED_ADMIN_PASSWORD='Admin!2345Demo' python -m app.db.seed",
            file=sys.stderr,
        )
        return 1

    print("\n--- Content (articles, videos, newsletters, alerts) ---")
    # seed_demo.main() logs in again and runs the full content + reindex flow.
    content_rc = seed_demo.main()
    if content_rc != 0:
        return content_rc

    print("\n--- User roster ---")
    created, reconciled = seed_users.seed_users(token)
    print(f"  roster: {created} created, {reconciled} status-reconciled")

    print("\n--- Analytics events ---")
    seed_events(token)

    print("\n" + "=" * 60)
    print("FULL DEMO SEED COMPLETE")
    print("=" * 60)
    print("  Sign in as admin:  admin@itservicehub.dev / Admin!2345Demo")
    print("  Sign in as user:   priya.sharma@itservicehub.dev / User!2345Demo")
    print("=" * 60)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
