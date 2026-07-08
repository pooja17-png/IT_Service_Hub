# Running IT Service Hub

Frontend foundation — React + TypeScript + Vite. No backend, APIs, or auth in
this sprint; every screen renders against mock data (`src/mocks/`).

## Prerequisites

- Node.js 20+ and npm
- Install dependencies once:

```bash
npm install
```

## Commands

Run these from the project root (`d:\IT_Service_Hub`).

| Task | Command | Notes |
|---|---|---|
| **Start dev server** | `npm run dev` | Vite dev server + HMR. Serves on `http://localhost:5173` (auto-increments to `5174`, `5175`… if the port is busy — use the port printed on the `Local:` line). |
| **Production build** | `npm run build` | Type-checks (`tsc -b`) then bundles to `dist/`. |
| **Preview the build** | `npm run preview` | Serves the built `dist/` locally to sanity-check production output. |
| **Type-check only** | `npm run typecheck` | `tsc -b --noEmit`, no bundle. |
| **Lint** | `npm run lint` | ESLint over the whole project. |
| **Lint & auto-fix** | `npm run lint:fix` | |
| **Format** | `npm run format` | Prettier write. |
| **Check formatting** | `npm run format:check` | Prettier check (CI-safe, no writes). |

Typical loop: `npm run dev`, edit, and rely on HMR. Before committing, run
`npm run typecheck` and `npm run lint`.

## Where to view each screen

There is no login gate yet, so navigate to routes directly by URL. Replace
`5173` with whatever port the dev server printed.

### Public

| Screen | URL |
|---|---|
| Landing | `http://localhost:5173/` |
| Login | `http://localhost:5173/login` |

### User Portal (`/app`)

| Screen | URL |
|---|---|
| Dashboard | `http://localhost:5173/app/dashboard` |
| AI Assistant | `http://localhost:5173/app/assistant` |
| Search | `http://localhost:5173/app/search` |
| Knowledge Base | `http://localhost:5173/app/knowledge` |
| Training Videos | `http://localhost:5173/app/videos` |
| Newsletters | `http://localhost:5173/app/newsletters` |
| IT Alerts | `http://localhost:5173/app/alerts` |
| Profile | `http://localhost:5173/app/profile` |
| Settings | `http://localhost:5173/app/settings` |

### Admin Portal — Enterprise Control Center (`/admin`)

`/admin` alone redirects to the dashboard.

| Screen | URL |
|---|---|
| **Executive Dashboard** | `http://localhost:5173/admin/dashboard` |
| User Management | `http://localhost:5173/admin/users` |
| User Profile & Activity | `http://localhost:5173/admin/users/usr_001` |
| User Activity (org overview) | `http://localhost:5173/admin/activity` |
| Knowledge Management | `http://localhost:5173/admin/knowledge` |
| Training Videos | `http://localhost:5173/admin/videos` |
| Newsletter Management | `http://localhost:5173/admin/newsletters` |
| IT Alerts | `http://localhost:5173/admin/alerts` |
| AI Management Center | `http://localhost:5173/admin/ai` |
| Enterprise Analytics | `http://localhost:5173/admin/analytics` |
| Settings | `http://localhost:5173/admin/settings` |

> Any admin user id from `src/mocks/admin.ts` works in the profile route, e.g.
> `/admin/users/usr_002`, `/admin/users/usr_004`. Clicking a row in **User
> Management** navigates there too.

## Tips

- **Dark mode:** use the theme toggle in the top bar (Light / Dark / System).
- **Port already in use:** an old dev server may be running. Stop it, or just
  use the higher port Vite prints.
