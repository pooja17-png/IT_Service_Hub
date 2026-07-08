# IT Service Hub — Executive Demo Runbook

This is the single guide for standing up and presenting IT Service Hub as a
polished, full-stack enterprise platform. It runs entirely on a laptop — no
Postgres, no cloud, no API keys — using a self-contained SQLite database and the
fully-offline AI engine.

---

## 1. One-command bring-up (Windows / PowerShell)

From the repository root:

```powershell
./scripts/demo.ps1
```

This will, in order:

1. migrate a fresh SQLite database (`backend/var/demo.db`),
2. seed roles, permissions, and the demo **admin** account,
3. start the FastAPI backend (SQLite + offline AI) on port 8000,
4. seed all demo content, the enterprise user roster, and analytics events,
5. start the Vite frontend on port 5173.

Flags:

| Flag | Effect |
|---|---|
| `-Fresh` | Delete and rebuild the demo database from scratch first. |
| `-SeedOnly` | Provision + seed, then exit without starting the frontend. |

Then open **http://localhost:5173**.

> First run takes a little longer: the offline embedding model loads and the AI
> vector store is built during seeding. Subsequent runs are fast.

### Manual bring-up (if you prefer explicit steps)

```powershell
cd backend
$env:DATABASE__URL = "sqlite+aiosqlite:///./var/demo.db"
$env:SEED_ADMIN_EMAIL = "admin@itservicehub.dev"
$env:SEED_ADMIN_PASSWORD = "Admin!2345Demo"

.venv\Scripts\python -m alembic upgrade head
.venv\Scripts\python -m app.db.seed          # roles + admin
.venv\Scripts\python -m uvicorn app.main:app --port 8000   # leave running

# in a second terminal, with the server up:
.venv\Scripts\python scripts\seed_all.py     # content + users + events

cd ../frontend
npm run dev
```

---

## 2. Demo credentials

| Role | Email | Password |
|---|---|---|
| **Employee** | `priya.sharma@itservicehub.dev` | `User!2345Demo` |
| **Administrator** | `admin@itservicehub.dev` | `Admin!2345Demo` |

The login screen has **Employee** / **Administrator** quick-fill buttons — click
one, then **Sign in**. (Every other seeded employee uses the password
`Employee!2345` if you want to sign in as someone else.)

---

## 3. What's seeded

| Area | Contents |
|---|---|
| Knowledge base | 12 substantive IT articles across 8 categories |
| Training videos | 8 videos with objectives + transcripts |
| Newsletters | 4 full multi-section issues |
| IT alerts | 8 alerts (incident / maintenance / change / announcement) |
| Users | 24 — a realistic enterprise directory across departments, locations, roles, and account states (active / inactive / suspended) |
| AI vector store | ~105 grounded chunks (articles + video transcripts + newsletters + alerts) |
| Analytics | A realistic spread of platform events for the live-events panel |

The AI assistant answers **only** from this seeded corpus (grounded, cited, with a
confidence score) — it never invents. Ask it "How do I reset my password?",
"How do I connect to the VPN?", or "How do I set up MFA?" for strong answers.

---

## 4. Suggested demo flow (≈8 minutes)

1. **Login** — show the branded split-screen sign-in; click **Employee**.
2. **Employee dashboard** — AI search hero, quick actions, recent IT news,
   active alerts with severity, knowledge cards, featured videos.
3. **AI Assistant** — ask "How do I reset my password?". Point out the
   **confidence badge**, the **cited sources**, follow-ups, and the workspace
   rail. Emphasise: grounded in approved knowledge, never the open web.
4. **Knowledge base** — filter/search, open an article, bookmark it (toast
   confirms), try "Ask AI about this article".
5. **Profile / Settings** — real account details; flip the theme (light/dark)
   live from Settings.
6. **Sign out, sign in as Administrator.**
7. **Admin dashboard** — the executive command center: health hero, 12 KPIs with
   trends, AI-surfaced recommended actions, platform-intelligence charts.
8. **User Management** — the live enterprise directory: search, filters, sortable
   columns, bulk actions, create/edit/deactivate (each confirmed with a toast).
9. **AI Management** + **Enterprise Analytics** — usage, quality, knowledge gaps,
   adoption, and content performance.

---

## 5. Notes for the presenter

- **Chat history is ephemeral to the visit on screen.** "New conversation"
  resets the transcript; nothing chat-related is shown as persisted history in
  the UI.
- **AI runs fully offline.** With no provider credentials set, the engine uses
  the grounded offline extractive provider — answers are real, cited, and drawn
  only from the seeded corpus. (A real LLM can be enabled later via
  `AI__PROVIDER` — see `docs/INTEGRATION.md`.)
- **Browser:** Chrome/Edge are the smoothest. The app is verified in Chromium,
  Firefox, and WebKit. On Firefox, prefer the address Vite prints; if a blank
  page appears at `localhost`, use `http://127.0.0.1:5173` instead (a local
  IPv6-vs-IPv4 resolution quirk, not an app bug).
- **Re-seeding is safe.** All seed scripts are idempotent; `demo.ps1 -Fresh`
  gives a pristine database if a walkthrough left test edits behind.
- **Accessibility:** every primary screen passes WCAG 2 AA contrast in both
  light and dark themes.

---

## 6. Troubleshooting

| Symptom | Fix |
|---|---|
| `demo.ps1` says the virtualenv is missing | `cd backend; python -m venv .venv; .venv\Scripts\pip install -r requirements.txt` |
| Login fails / no data | Ensure the backend is up (http://localhost:8000/health) and re-run `scripts/seed_all.py`. |
| Want a clean slate | `./scripts/demo.ps1 -Fresh` |
| Port already in use | Stop the previous `uvicorn` / `vite` process, or reboot the terminals. |
