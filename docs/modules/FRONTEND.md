# Frontend Module (`frontend/`)

The single-page application. React 19 · TypeScript 5.7 (strict) · Vite 6 · React Router 7 ·
TanStack Query 5 · Tailwind CSS v4 · Radix UI.

The app is **two portals sharing one shell**, plus a public zone:

- **Public** — `/` (landing) and `/login`.
- **User portal** — `/app/*`, behind `ProtectedRoute` (any authenticated user).
- **Admin portal** — `/admin/*`, behind `RoleRoute role="admin"`.

It talks to the FastAPI backend over REST at `http://localhost:8000/api/v1` (dev) using JWT
Bearer auth with transparent refresh. **Server state** is owned by TanStack Query; light
**client state** (theme, disclosures, recently-viewed, video progress) lives in React state /
`localStorage`.

---

## 1. Directory layout (`frontend/src/`)

```
src/
├── main.tsx                 # React root (StrictMode)
├── App.tsx                  # composition root: providers + error boundary + router + toaster
├── api/                     # HTTP client, react-query hooks, adapters, tokenStore, queryKeys
├── auth/                    # AuthProvider, route guards, useAuth, token→profile mapping
├── components/              # common / feedback / layout / ui
├── config/                  # env (zod-validated), api, app, features, ai, navigation
├── constants/routes.ts      # ROUTES — the single source of truth for paths
├── hooks/                   # client-side hooks (theme, disclosure, media query, …)
├── lib/                     # cn(), formatters, motion variants
├── mocks/                   # decorative UI seed content (NOT the data source)
├── pages/                   # public / app / admin feature screens
├── providers/               # AppProviders, QueryProvider, theme
├── routes/router.tsx        # the route tree (createBrowserRouter)
├── styles/globals.css       # Tailwind v4 + design tokens
└── types/                   # domain types
```

---

## 2. Bootstrap & providers

`main.tsx` mounts `<App/>` in `StrictMode`. `App.tsx` wires the composition root: providers,
a "skip to content" link, an `ErrorBoundary` around the router, and the global `Toaster`.

Provider nesting (`providers/AppProviders.tsx`) — order is deliberate:

```
ErrorBoundary → ThemeProvider → QueryProvider → AuthProvider → TooltipProvider → children
```

- `ErrorBoundary` outermost so any render failure degrades gracefully.
- `QueryProvider` sits **above** `AuthProvider` so logout/expiry can `queryClient.clear()`.
- QueryClient defaults (tuned for an internal app): `staleTime 60s`, `gcTime 5m`, `retry 1`,
  `refetchOnWindowFocus false`.

---

## 3. Routing (`routes/router.tsx`, `constants/routes.ts`)

Defined with `createBrowserRouter`. Every route group is **code-split** — a `lazyRoute`
helper lazy-loads a named export inside `<Suspense fallback={<LoadingScreen/>}>`. All paths
come from the **`ROUTES`** table (with `:param` patterns and builder functions like
`ROUTES.app.knowledgeArticle(id)`) — never hardcode a path string.

```
/                         LandingPage
/login                    LoginPage (inside AuthLayout)

ProtectedRoute → UserPortalLayout (/app)
  /app/dashboard          DashboardView
  /app/assistant          AssistantView (AI chat)
  /app/search             SearchView
  /app/knowledge[/:id]    KnowledgeBaseView / ArticleDetailView
  /app/videos[/:id]       VideosView / VideoDetailView
  /app/newsletters[/:id]  NewslettersView / NewsletterDetailView
  /app/alerts             AlertsView
  /app/profile · settings ProfileView / UserSettingsView

RoleRoute admin → AdminPortalLayout (/admin)
  /admin/dashboard                              DashboardView (admin briefing)
  /admin/users[/:id] · /admin/activity          UsersView / UserProfileView / ActivityOverviewView
  /admin/{knowledge,videos,newsletters,alerts}  ContentManagementView (one view, param type=…)
  /admin/ai                                     AICenterView
  /admin/analytics                              AnalyticsView
  /admin/settings                               SettingsView

*                         NotFoundPage
```

`/app` and `/admin` index routes redirect to their dashboards.

---

## 4. Authentication & authorization (`auth/`)

### Session flow

1. `login(email, password)` → `POST auth/login` → the client stores the returned tokens and
   calls `GET users/me` to hydrate the user.
2. On any request that 401s, the API client performs a **single-flight refresh** (`POST
   auth/refresh`) and retries once.
3. If refresh fails, `onSessionExpired()` clears tokens + the query cache and routes to
   `/login`.

### Key pieces

- **`AuthProvider.tsx`** — owns the session; bootstraps from a persisted token; exposes
  `login`, `logout`, `hasPermission(code)`, `hasRole(code)`, `isAdmin`, `status`
  (`loading | authenticated | unauthenticated`). Derives `primaryRole` (`admin | user`)
  from the backend's `is_superuser`/`roles`.
- **`ProtectedRoute` / `RoleRoute`** — the route guards. `ProtectedRoute` shows a loading
  screen while restoring the session, then either renders `<Outlet/>` or redirects to
  `/login`. `RoleRoute` additionally redirects an authenticated-but-unauthorized user to
  `/app/dashboard`.
- **`tokenStore.ts`** — persists access + refresh tokens to `localStorage` (key
  `ish.auth.v1`), mirrored in memory, with **cross-tab sync** via the `storage` event.
  In-code note: `localStorage` is the pragmatic choice for this internal SPA; a hardened
  deploy would move the refresh token to an HttpOnly cookie — and this file would be the
  only one to change.

---

## 5. Data layer (`api/`)

### The HTTP client (`api/client.ts`)

The single seam between the app and the backend. `api.{get,post,patch,put,delete}` and
`api.auth.{login,logout}`. It:

- builds absolute URLs from `config.api.endpoint(path)` (no hardcoded hosts anywhere else);
- attaches `Authorization: Bearer <token>` unless `anonymous: true`;
- **unwraps** the success envelope (`{success, data, meta}` → `data`);
- maps the error envelope to a typed `ApiError`;
- times out via `AbortController`;
- performs **single-flight transparent refresh** on 401, then one retry.

### React Query hooks (`api/hooks/`)

One module per domain (`useKnowledge`, `useVideos`, `useNewsletters`, `useAlerts`,
`useSearch`, `useAi`, `useBookmarksApi`, `useActivity`, `useCategories`, `useUsers`,
`useAnalytics`). A hook fetches via the client, maps the wire shape to a domain type, and
caches under a key from the `qk` factory.

- **Cache keys** — the centralized `qk` factory (`api/queryKeys.ts`) is the *only* source of
  query keys (e.g. `qk.knowledge.list(params)`), so invalidation is refactor-safe.
- **Adapters** — `api/adapters.ts` is the **only** place that translates snake_case wire
  shapes (`api/types.ts`) into camelCase domain types (`@/types`). This is what makes the
  live API and any mock interchangeable to components.

```
Component → useArticles() → api.get() → adapter (toArticle) → domain type → cached by qk
                                     └─ Bearer JWT ─► backend /api/v1
```

Components consume **hooks**; only the auth layer touches the `api` client directly.

---

## 6. Configuration (`config/`)

The **one** entry point for runtime config. Import `config` from `@/config`; **never** read
`import.meta.env` outside `config/env.ts`.

- **`env.ts`** — the only file touching `import.meta.env`. Validates all `VITE_*` with **Zod**
  and **fails fast at boot** on bad config.
- **`api.config.ts`** — derives `versionedBaseUrl` (`VITE_API_BASE_URL` + `/` +
  `VITE_API_VERSION` = `http://localhost:8000/api/v1`) plus auth/upload/ws URLs, timeout,
  and `endpoint(path)`.
- **`app.config.ts`** — name, `themeStorageKey: 'ish-theme'`, etc.
- **`features.config.ts`** — feature flags + `isFeatureEnabled(flag)`.
- **`ai.config.ts`** — UI-facing AI provider **label** only (no credentials on the client).
- **`navigation.tsx`** — declarative `userNavigation` / `adminNavigation` that the sidebars
  render from.

### Environment variables (all `VITE_*`, all public)

Only `VITE_`-prefixed vars are bundled into the browser — treat every value as **public**,
never put secrets here. Full table in [ENVIRONMENT_VARIABLES.md](../ENVIRONMENT_VARIABLES.md);
the essentials:

| Variable | Purpose | Dev value |
|---|---|---|
| `VITE_API_BASE_URL` | Backend REST base | `http://localhost:8000/api` |
| `VITE_API_VERSION` | Version segment | `v1` |
| `VITE_API_TIMEOUT_MS` | Request timeout | `30000` |
| `VITE_APP_ENV` | Environment name | `development` |
| `VITE_ENABLE_*` | Feature flags (ai, analytics, notifications, feedback, video upload, newsletter, mock data, maintenance, debug) | mostly `true` |
| `VITE_AI_PROVIDER` | AI provider label for UI | `claude` |
| `VITE_WS_BASE_URL` | WebSocket base | `ws://localhost:8000/ws` |

Vite env precedence: `.env` < `.env.[mode]` < `.env.local` < `.env.[mode].local`.

---

## 7. Component library & shell (`components/`)

- **`components/ui/`** — shadcn-style primitives built on Radix UI + `class-variance-authority`
  (`cva`) variants, merged with `cn()` (`clsx` + `tailwind-merge`), forward-ref, `asChild`.
  All styling comes from design tokens — feature code never writes ad-hoc button styles, it
  picks a variant. Includes `avatar`, `badge`, `button`, `card`, `checkbox`, `drawer`,
  `dropdown-menu`, `form-field`, `input`, `label`, `modal`, `select`, `separator`, `table`,
  `tabs`, `textarea`, `toaster`, `tooltip`.
- **`components/layout/`** — `PortalShell`, a single portal-agnostic shell used by **both**
  portals (nav sections + user injected): collapsible `Sidebar`, `MobileNavDrawer`, sticky
  `TopBar`, and an animated `<Outlet/>` (Framer Motion, keyed by pathname).
- **`components/common/`** — `Breadcrumb`, `GlobalSearch`, `Logo`, `NotificationCenter`,
  `PageContainer`, `PageHeader`, `StatusBadge`, `ThemeToggle`, `UserMenu`.
- **`components/feedback/`** — `ErrorBoundary`, `ErrorState`, `EmptyState`, `LoadingScreen`,
  `Skeleton`, `Spinner`.

---

## 8. Pages (`pages/`)

Route wrappers live in `pages/app/index.tsx` and `pages/admin/index.tsx`; each renders a
feature `*View`.

- **Public** (`pages/public/`) — `LandingPage` (composed from `landing/` sections) and
  `LoginPage`.
- **User portal** (`pages/app/`) — dashboard, AI assistant, search, knowledge
  (list + article detail), videos (list + detail with progress), newsletters (list +
  reader), alerts board, profile & settings. `_shared/` holds cross-page atoms
  (`AiActionButton`, `BookmarkButton`, `ContentHero`, `DifficultyBadge`, `ProgressBar`, …).
- **Admin portal** (`pages/admin/`) — the "control center": dashboard briefing, user
  management + activity, a single **`ContentManagementView`** parameterized by `type`
  (`article|video|newsletter|alert`) that drives all four content editors, AI center,
  analytics, and settings. `admin/_shared/` includes an admin UI kit and a hand-rolled SVG
  **charts** package (`AreaChart`, `BarChart`, `LineChart`, `DonutChart`, `Sparkline`) — no
  external chart library.

---

## 9. Theming (`providers/theme/`)

`ThemeProvider` supports `light | dark | system`, persists the choice to `localStorage`
(`ish-theme`), toggles the `.dark` class on `<html>`, and follows OS `prefers-color-scheme`
while set to `system`. An inline script in `index.html` prevents the initial flash.
Consumed via `useTheme()` and the `ThemeToggle` component. Tokens live in
`styles/globals.css` (Tailwind v4, CSS-configured — there is no `tailwind.config.js`).

---

## 10. Client hooks & utilities

- **`hooks/`** — `useTheme`, `useDisclosure` (`{isOpen, open, close, toggle}`),
  `useMediaQuery`, `useBookmarks` (wraps the bookmark API + toasts), `useRecentlyViewed`,
  `useVideoProgress` (both `localStorage`-backed via `useSyncExternalStore`).
- **`lib/`** — `utils.ts` (`cn()`), `format.ts` (formatters), `motion.ts` (Framer Motion
  variants).

---

## 11. Mock data — is the app on mocks?

**No — the app uses the real backend.** `.env.development` and `.env.local` set
`VITE_ENABLE_MOCK_DATA="false"`, and no data hook branches on the flag — hooks call the live
API unconditionally. `src/mocks/` provides **decorative UI seed content only** (category
chips, suggestion cards, illustrative admin chart series) that views import to *dress* live
data. Primary content — articles, videos, alerts, users, AI answers — comes from the API.

---

## 12. Build & tooling

npm scripts and the full command reference are in [COMMANDS.md](../COMMANDS.md). Key facts:

- **Dev server:** `npm run dev` → http://localhost:5173. `vite.config.ts` sets `server: {
  host: true }` so the app is reachable on `localhost`, `127.0.0.1`, and the LAN IP (avoids
  the IPv6-vs-IPv4 "blank page in one browser" gotcha). **No dev proxy** — the app calls the
  backend directly at the absolute `VITE_API_BASE_URL`, relying on backend CORS.
- **Build:** `npm run build` = `tsc -b && vite build`. Vendor chunks are split
  (`react-vendor`, `query-vendor`, `motion-vendor`) on top of per-route `React.lazy`.
- **Quality:** strict TypeScript (project references), ESLint flat config
  (`typescript-eslint` type-checked rules, react-hooks, consistent type imports), Prettier
  with `prettier-plugin-tailwindcss`.
- **Alias:** `@` → `./src`.

---

## Conventions & guardrails

- Never read `import.meta.env` directly — use `@/config`.
- Never hardcode URLs (`config.api.endpoint()`) or route paths (`ROUTES`).
- snake_case ↔ camelCase translation happens **only** in `api/adapters.ts`.
- Query cache keys come **only** from the `qk` factory.
- Style primitives with `cva` variants in `components/ui`, never ad-hoc classes in feature
  code.
- Components consume **hooks**; only the auth layer touches the `api` client directly.

---

## Related

- [BACKEND_API.md](../modules/BACKEND_API.md) — the endpoints these hooks call
- [INTEGRATION.md](../INTEGRATION.md) — the full-stack integration walkthrough
- [ENVIRONMENT_VARIABLES.md](../ENVIRONMENT_VARIABLES.md) — all `VITE_*` variables
