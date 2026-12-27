# Structure Steering — DSA Streak Tracker

## Guiding Principles

- **Co-location over sprawl.** Keep related code close together. Feature-level folders are preferred over global layer folders once the app grows beyond a few features.
- **Barrel files are banned.** Do not create `index.ts` re-exports. Import the actual file. Barrel files cause circular dependency issues and slow down Turbopack HMR.
- **`app/` is for routing only.** Route segments contain only `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, and `route.ts`. All logic lives outside `app/`.
- **Server-only code is explicitly marked.** Files that must never be bundled for the browser use the `server-only` package (add it when first needed).
- **Types live with their feature.** Shared cross-feature types live in `lib/types/`. Feature-specific types live inside the feature folder.

---

## Directory Tree

```
dsa-streak-tracker/
├── app/                              # Next.js App Router — routing only
│   ├── layout.tsx                    # Root layout (fonts, global providers)
│   ├── page.tsx                      # Landing / marketing page
│   ├── globals.css                   # Tailwind base styles
│   │
│   ├── (auth)/                       # Auth route group — no shared layout chrome
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── register/
│   │   │   └── page.tsx
│   │   └── callback/
│   │       └── route.ts              # CANONICAL auth callback — Supabase email/OAuth code exchange
│   │                                 # URL: /callback (route group name is stripped from URL)
│   │
│   ├── (dashboard)/                  # Authenticated route group — shared dashboard layout
│   │   ├── layout.tsx                # Auth guard + sidebar/nav shell
│   │   ├── dashboard/
│   │   │   └── page.tsx              # Main dashboard: streak, heatmap, quick stats
│   │   ├── problems/
│   │   │   ├── page.tsx              # Problem log list
│   │   │   └── new/
│   │   │       └── page.tsx          # Add manual problem form
│   │   ├── platforms/
│   │   │   └── page.tsx              # Connected platform accounts management
│   │   ├── analytics/
│   │   │   └── page.tsx              # Daily/weekly/monthly charts
│   │   └── settings/
│   │       └── page.tsx              # Profile, timezone, privacy settings
│   │
│   ├── u/
│   │   └── [username]/
│   │       └── page.tsx              # Public profile page (unauthenticated access)
│   │
│   └── api/                          # Route Handlers — server-only
│       ├── problems/
│       │   └── route.ts              # POST /api/problems, GET /api/problems
│       ├── platforms/
│       │   ├── route.ts              # GET /api/platforms (list supported platforms)
│       │   └── connected/
│       │       ├── route.ts          # GET /api/platforms/connected, POST /api/platforms/connected
│       │       └── [id]/
│       │           ├── route.ts      # DELETE /api/platforms/connected/[id]
│       │           └── sync/
│       │               └── route.ts  # POST /api/platforms/connected/[id]/sync
│       ├── streak/
│       │   └── route.ts              # GET /api/streak
│       └── analytics/
│           ├── heatmap/
│           │   └── route.ts          # GET /api/analytics/heatmap
│           └── summary/
│               └── route.ts          # GET /api/analytics/summary
│
├── lib/                              # Shared infrastructure and utilities
│   ├── supabase/
│   │   ├── server.ts                 # createClient() — authenticated user session (RLS applies)
│   │   ├── service.ts                # createServiceClient() — service role, bypasses RLS (server-only)
│   │   ├── middleware.ts             # createClient() for middleware cookie handling
│   │   └── browser.ts               # createClient() singleton for Client Components
│   │
│   ├── types/                        # Cross-feature shared types
│   │   ├── database.ts               # Generated Supabase database types (auto-generated)
│   │   ├── api.ts                    # API request/response shapes
│   │   └── common.ts                 # Shared Result<T> type, pagination, etc.
│   │
│   ├── validations/                  # Zod schemas for all external inputs
│   │   ├── auth.ts                   # Login/register schemas
│   │   ├── problem.ts                # Manual problem entry schema
│   │   ├── platform.ts               # Platform connection schema
│   │   └── profile.ts                # Profile update schema
│   │
│   ├── env.ts                        # Typed, validated environment variable access
│   └── constants.ts                  # App-wide constants (platform slugs, difficulty levels)
│
├── features/                         # Feature modules — each owns its own components, services, types
│   │
│   ├── auth/
│   │   ├── components/
│   │   │   ├── LoginForm.tsx
│   │   │   └── RegisterForm.tsx
│   │   └── actions.ts                # Server Actions for login/register/logout
│   │
│   ├── problems/
│   │   ├── components/
│   │   │   ├── ProblemList.tsx
│   │   │   ├── ProblemCard.tsx
│   │   │   └── AddProblemForm.tsx
│   │   ├── services/
│   │   │   └── problems.service.ts   # CRUD for solved_problems table
│   │   └── types.ts                  # Problem-specific types
│   │
│   ├── streak/
│   │   ├── components/
│   │   │   ├── StreakCounter.tsx
│   │   │   └── StreakSummary.tsx
│   │   ├── services/
│   │   │   └── streak.service.ts     # computeCurrentStreak, computeLongestStreak
│   │   ├── streak.ts                 # Pure streak calculation logic (no I/O)
│   │   └── streak.test.ts            # Unit tests for streak logic
│   │
│   ├── heatmap/
│   │   ├── components/
│   │   │   └── ContributionHeatmap.tsx
│   │   └── heatmap.ts                # Build heatmap data from activity dates
│   │
│   ├── analytics/
│   │   ├── components/
│   │   │   ├── DailyChart.tsx
│   │   │   ├── WeeklyChart.tsx
│   │   │   ├── MonthlyChart.tsx
│   │   │   └── PlatformBreakdown.tsx
│   │   └── services/
│   │       └── analytics.service.ts  # Aggregate queries for charts
│   │
│   ├── platforms/
│   │   ├── components/
│   │   │   ├── PlatformList.tsx
│   │   │   └── ConnectPlatformCard.tsx
│   │   ├── services/
│   │   │   └── platforms.service.ts  # CRUD for connected_platform_accounts
│   │   └── types.ts
│   │
│   ├── sync/
│   │   ├── adapters/                 # One file per platform adapter
│   │   │   ├── adapter.interface.ts  # IPlatformAdapter contract
│   │   │   ├── codeforces.adapter.ts
│   │   │   ├── leetcode.adapter.ts
│   │   │   ├── geeksforgeeks.adapter.ts
│   │   │   └── hackerrank.adapter.ts
│   │   ├── services/
│   │   │   └── sync.service.ts       # Orchestrates adapter calls + dedup + persistence
│   │   └── types.ts                  # RawSubmission, SyncResult types
│   │
│   └── profile/
│       ├── components/
│       │   ├── ProfileHeader.tsx
│       │   ├── ProfileSettingsForm.tsx
│       │   └── PublicProfile.tsx
│       └── services/
│           └── profile.service.ts    # Read/update profiles table
│
├── components/                       # Truly shared UI primitives (no business logic)
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Card.tsx
│   │   ├── Badge.tsx
│   │   ├── Select.tsx
│   │   ├── Toast.tsx
│   │   └── Skeleton.tsx
│   └── layout/
│       ├── Sidebar.tsx
│       ├── TopNav.tsx
│       └── PageHeader.tsx
│
├── middleware.ts                      # Auth session refresh + route protection
│
├── supabase/                          # Supabase project config (CLI-managed)
│   ├── migrations/                    # Sequential .sql migration files
│   └── config.toml                    # Supabase CLI project config
│
├── .env.example                       # Documented env variable template (committed)
├── .env.local                         # Local secrets (git-ignored)
├── .kiro/
│   ├── steering/
│   │   ├── product.md
│   │   ├── tech.md
│   │   └── structure.md
│   └── specs/
│       └── dsa-streak-tracker/
│           ├── requirements.md
│           ├── design.md
│           └── tasks.md
├── next.config.ts
├── tsconfig.json
├── eslint.config.mjs
├── package.json
└── AGENTS.md
```

---

## Key Structural Rules

### `app/` route groups
- `(auth)` and `(dashboard)` are route groups (the parentheses mean the folder name does not appear in the URL). They allow separate layouts without changing URL paths.
- The `(dashboard)/layout.tsx` performs the auth guard. Any route inside `(dashboard)/` is automatically protected.
- All pages under `(dashboard)/` are Server Components by default and read session data server-side.

### `features/` modules
- Each feature folder is self-contained: components, services, and types that belong to that feature live inside it.
- Cross-feature imports go one direction only: a feature can import from `lib/` and `components/`, but features must not import from each other's internals.
- If two features share logic, extract that logic to `lib/`.

### `lib/supabase/`
- `server.ts` exports a function `createClient()` that returns a `SupabaseClient` using `createServerClient` from `@supabase/ssr`. It reads cookies from the Next.js `cookies()` API. Used for all requests that run under the authenticated user's session (RLS applies).
- `browser.ts` exports a singleton `createClient()` using `createBrowserClient`. It is marked `'use client'` only where instantiated, not in the factory itself.
- `middleware.ts` exports a `createClient()` for use in `middleware.ts` at the root that uses `NextRequest`/`NextResponse` cookies.
- `service.ts` exports a `createServiceClient()` that returns a `SupabaseClient` using `createClient` from `@supabase/supabase-js` with `SUPABASE_SERVICE_ROLE_KEY`. This client bypasses RLS entirely and is used **only** in server-side Route Handlers that need elevated access (e.g., the sync bulk-insert, writing to `sync_history`). This file must import `server-only` at the top to prevent it from ever being bundled for the browser.

### `features/sync/adapters/`
- Every adapter implements `IPlatformAdapter`:
  ```ts
  interface IPlatformAdapter {
    readonly platformSlug: string;
    fetchSubmissions(account: ConnectedPlatformAccount): Promise<RawSubmission[]>;
  }
  ```
- An adapter must not write to the database. It returns raw data; `sync.service.ts` handles persistence and deduplication.
- If a platform's API is unreliable or unofficial, the adapter must document this clearly and throw a `PlatformUnavailableError` rather than silently returning empty data.

### `supabase/migrations/`
- Files are named `YYYYMMDDHHMMSS_description.sql`.
- Each file is applied exactly once. Never edit a migration that has been applied to any environment.
- Migrations include table definitions, RLS policies, indexes, and triggers.

### Middleware (`middleware.ts`)
- Runs on all routes matching the config matcher.
- Responsibilities: refresh the Supabase session cookie, redirect unauthenticated requests to `/login`.
- Does not perform business logic.

---

## Naming Conventions

| Thing | Convention | Example |
|---|---|---|
| Files (components) | PascalCase | `StreakCounter.tsx` |
| Files (non-component) | camelCase | `streak.service.ts` |
| Files (route handlers) | lowercase | `route.ts` |
| Directories | kebab-case | `connected-platforms/` |
| Types / Interfaces | PascalCase | `SolvedProblem` |
| Variables / functions | camelCase | `computeCurrentStreak` |
| DB columns | snake_case | `external_submission_id` |
| DB tables | snake_case, plural | `solved_problems` |
| Env variables | SCREAMING_SNAKE_CASE | `SUPABASE_SERVICE_ROLE_KEY` |
| Constants | SCREAMING_SNAKE_CASE | `MAX_PLATFORMS_PER_USER` |
| CSS classes | Tailwind utility classes only | — |
