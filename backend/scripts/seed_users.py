"""Realistic user-roster seed for the IT Service Hub demo.

Populates a *running* FastAPI server with a believable enterprise directory so the
admin **User Management**, **Activity**, and executive dashboards render like a
live platform rather than a two-row prototype. It creates ~20 employees across
departments and locations, assigns roles, and sets each account's lifecycle
status (active / inactive / suspended) so the status filters and badges have real
variety to show.

The backend user model tracks identity + status only; the richer directory
metadata the admin UI displays (department, job title, location, engagement) is
derived deterministically on the frontend from each user's stable id/email — see
``frontend/src/api/adapters.ts::toManagedUser``. Seeding real, varied *names,
emails, roles and statuses* here is what makes that derivation land on a diverse,
enterprise-looking roster.

Idempotent: users are keyed by email. An existing email is skipped (its status is
still reconciled), so re-running never creates duplicates.

How to run
----------
The server must already be LIVE at http://127.0.0.1:8000 and the RBAC seed must
have created the admin account (see scripts/seed_all.py, which chains everything).

    d:\\IT_Service_Hub\\backend\\.venv\\Scripts\\python.exe \\
        d:\\IT_Service_Hub\\backend\\scripts\\seed_users.py

Env overrides: SEED_BASE_URL, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD,
SEED_USER_PASSWORD, SEED_TIMEOUT, SEED_REQUEST_DELAY, SEED_MAX_RETRIES.
"""

from __future__ import annotations

import os
import sys
from typing import Any

# Reuse the battle-tested HTTP/envelope/login helpers from the content seeder so
# rate-limit backoff, envelope unwrapping and auth behave identically.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from seed_demo import ApiError, api_raw, login  # noqa: E402

# A single shared password for every demo employee keeps sign-in trivial during a
# walkthrough. It satisfies the policy (>=12 chars, upper + lower + digit + symbol).
USER_PASSWORD = os.environ.get("SEED_USER_PASSWORD", "Employee!2345")

# Map the UI's four presentation statuses onto the backend's three lifecycle
# states. "invited"/"deactivated" both collapse to "inactive" server-side; the
# frontend re-derives the display label.
_STATUS_TO_BACKEND = {
    "active": "active",
    "invited": "inactive",
    "suspended": "suspended",
    "deactivated": "inactive",
}

# The demo roster — realistic personas spread across departments, locations and
# account states. Emails use the demo domain so they sit alongside the seeded
# admin + priya.sharma accounts. Kept in sync (names/roles) with the frontend
# reference roster in mocks/admin.ts so the two never look contradictory.
ROSTER: list[dict[str, str]] = [
    {"name": "Maria Alvarez",   "email": "maria.alvarez@itservicehub.dev",   "role": "admin", "status": "active"},
    {"name": "David Chen",      "email": "david.chen@itservicehub.dev",      "role": "user",  "status": "active"},
    {"name": "Sam Okoro",       "email": "sam.okoro@itservicehub.dev",       "role": "admin", "status": "active"},
    {"name": "Elena Petrova",   "email": "elena.petrova@itservicehub.dev",   "role": "user",  "status": "active"},
    {"name": "James Wilson",    "email": "james.wilson@itservicehub.dev",    "role": "user",  "status": "active"},
    {"name": "Aisha Khan",      "email": "aisha.khan@itservicehub.dev",      "role": "user",  "status": "invited"},
    {"name": "Liam Murphy",     "email": "liam.murphy@itservicehub.dev",     "role": "user",  "status": "active"},
    {"name": "Sofia Rossi",     "email": "sofia.rossi@itservicehub.dev",     "role": "user",  "status": "suspended"},
    {"name": "Noah Kim",        "email": "noah.kim@itservicehub.dev",        "role": "user",  "status": "active"},
    {"name": "Grace Adebayo",   "email": "grace.adebayo@itservicehub.dev",   "role": "user",  "status": "active"},
    {"name": "Tom Becker",      "email": "tom.becker@itservicehub.dev",      "role": "user",  "status": "deactivated"},
    {"name": "Yuki Tanaka",     "email": "yuki.tanaka@itservicehub.dev",     "role": "user",  "status": "active"},
    {"name": "Isabella Santos", "email": "isabella.santos@itservicehub.dev", "role": "user",  "status": "active"},
    {"name": "Omar Haddad",     "email": "omar.haddad@itservicehub.dev",     "role": "user",  "status": "active"},
    {"name": "Hannah Schmidt",  "email": "hannah.schmidt@itservicehub.dev",  "role": "user",  "status": "active"},
    {"name": "Carlos Mendez",   "email": "carlos.mendez@itservicehub.dev",   "role": "user",  "status": "active"},
    {"name": "Fatima Al-Sayed", "email": "fatima.al-sayed@itservicehub.dev", "role": "admin", "status": "active"},
    {"name": "Ethan Brooks",    "email": "ethan.brooks@itservicehub.dev",    "role": "user",  "status": "invited"},
    {"name": "Mei Lin",         "email": "mei.lin@itservicehub.dev",         "role": "user",  "status": "active"},
    {"name": "Lucas Silva",     "email": "lucas.silva@itservicehub.dev",     "role": "user",  "status": "active"},
    {"name": "Anna Kowalski",   "email": "anna.kowalski@itservicehub.dev",   "role": "user",  "status": "active"},
    {"name": "Raj Patel",       "email": "raj.patel@itservicehub.dev",       "role": "user",  "status": "active"},
]


def _existing_emails(token: str) -> dict[str, dict[str, Any]]:
    """Return {email: user} for every user the server already has."""
    out: dict[str, dict[str, Any]] = {}
    page = 1
    while True:
        status, data = api_raw("GET", f"/users?page={page}&page_size=100", token)
        if status != 200:
            raise ApiError("GET", "/users", status, data)
        items = data["items"] if isinstance(data, dict) else data
        if not items:
            break
        for u in items:
            out[u["email"]] = u
        total = data.get("total") if isinstance(data, dict) else None
        if total is None or len(out) >= total:
            break
        page += 1
    return out


def seed_users(token: str) -> tuple[int, int]:
    existing = _existing_emails(token)
    created = reconciled = 0

    for person in ROSTER:
        email = person["email"]
        backend_status = _STATUS_TO_BACKEND[person["status"]]
        found = existing.get(email)

        if found is None:
            status, data = api_raw(
                "POST",
                "/users",
                token,
                {
                    "email": email,
                    "full_name": person["name"],
                    "password": USER_PASSWORD,
                    "role_codes": [person["role"]],
                },
            )
            if status in (200, 201):
                created += 1
                found = data
                print(f"  + user created:  {person['name']:<18} ({person['role']})")
            elif status == 409:
                print(f"  = user exists:   {person['name']}")
                found = existing.get(email)
            else:
                raise ApiError("POST", "/users", status, data)
        else:
            print(f"  = user exists:   {person['name']}")

        # Reconcile status (a fresh account defaults to active; only patch when the
        # target differs, to keep the run quiet and cheap).
        if found and found.get("status") != backend_status:
            uid = found["id"]
            status, data = api_raw(
                "PATCH", f"/users/{uid}", token, {"status": backend_status}
            )
            if status == 200:
                reconciled += 1
            elif status not in (200, 409, 422):
                raise ApiError("PATCH", f"/users/{uid}", status, data)

    return created, reconciled


def main() -> int:
    print("Seeding demo user roster...\n")
    try:
        token = login()
    except ApiError as exc:
        print(f"Login failed: {exc}", file=sys.stderr)
        print(
            "Ensure the server is running and the admin account is seeded "
            "(run scripts/seed_all.py, or app.db.seed with SEED_ADMIN_* set).",
            file=sys.stderr,
        )
        return 1

    created, reconciled = seed_users(token)

    print("\n" + "=" * 60)
    print("USER ROSTER SUMMARY")
    print("=" * 60)
    print(f"  Roster size       {len(ROSTER)}")
    print(f"  Created           {created}")
    print(f"  Status reconciled {reconciled}")
    print(f"  Shared password   {USER_PASSWORD}")
    print("=" * 60)
    print("\nDone. The admin directory is populated.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
