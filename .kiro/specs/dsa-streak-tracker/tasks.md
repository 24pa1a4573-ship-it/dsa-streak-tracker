# Tasks — DSA Streak Tracker

## Document Purpose

This file is the implementation task backlog. Each task is small enough to be completed and reviewed in a single session. Tasks are ordered by dependency; later phases assume earlier ones are complete. Each task specifies its dependencies, what done looks like (acceptance criteria), and what must be tested.

> **Status key:** `[ ]` not started · `[~]` in progress · `[x]` done

---

## Phase 1 — Project Foundation

### T1.5 — Vitest setup

**Description:** Configure Vitest for unit and integration testing. This must exist before any task that creates `.test.ts` files.

**Dependencies:** None (can run in parallel with T1.1).

**Files to create/modify:**
- `vitest.config.ts`
- `package.json` (add `test` and `test:coverage` scripts)

**Acceptance criteria:**
- `npm test` discovers and runs all `*.test.ts` files in the project.
- Coverage report can be generated with `npm run test:coverage`.
- Tests that need Supabase use a test client pointed at the local Supabase instance (not mocked).
- Tests that test pure functions use no external dependencies.
- Vitest is added as a `devDependency`. Document the reason: required for unit and integration tests as specified in `tech.md`.

**Testing:** Run `npm test` with an empty test suite → exits 0 with "no tests found" (or equivalent).

---

### T1.1 — Environment variable setup and validation

**Description:** Create `lib/env.ts` that reads all required environment variables, asserts they are defined, and exports them as typed constants. Create `.env.example` documenting every variable.

**Dependencies:** None.

**Files to create:**
- `lib/env.ts`
- `.env.example`

**Acceptance criteria:**
- `lib/env.ts` throws a descriptive error at module load time if `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, or `NEXT_PUBLIC_APP_URL` are missing.
- `SUPABASE_SERVICE_ROLE_KEY` is validated as a server-only variable (not prefixed `NEXT_PUBLIC_`).
- `.env.example` documents every variable with a placeholder and one-line description.
- `.env.local` is confirmed to exist in `.gitignore`.

**Testing:**
- No unit test needed; the throw-at-load pattern is self-enforcing in development.

---

### T1.2 — Supabase client factories

**Description:** Create the three Supabase client factories: server, browser, and middleware.

**Dependencies:** T1.1.

**Files to create:**
- `lib/supabase/server.ts`
- `lib/supabase/service.ts`
- `lib/supabase/browser.ts`
- `lib/supabase/middleware.ts`

**Acceptance criteria:**
- `server.ts` exports `createClient()` using `createServerClient` from `@supabase/ssr`, wired to `next/headers` `cookies()`.
- `service.ts` exports `createServiceClient()` using `createClient` from `@supabase/supabase-js` with `SUPABASE_SERVICE_ROLE_KEY`. The first line of this file is `import 'server-only'`. The returned client bypasses RLS.
- `browser.ts` exports `createClient()` using `createBrowserClient`, wrapped in a singleton pattern so it is not re-instantiated on every render.
- `middleware.ts` exports `createClient(request, response)` using `createServerClient` wired to `NextRequest`/`NextResponse` cookies.
- None of the factories import from each other.
- `SUPABASE_SERVICE_ROLE_KEY` is used only in `service.ts`, never in `browser.ts`, `server.ts`, or `middleware.ts`.

**Testing:**
- Manual: `next dev` starts without errors after adding a valid `.env.local`.

---

### T1.3 — Next.js middleware for auth and session refresh

**Description:** Create `middleware.ts` at the project root. It refreshes the Supabase session on every request and redirects unauthenticated users away from protected routes.

**Dependencies:** T1.2.

**Files to create:**
- `middleware.ts`

**Acceptance criteria:**
- Requests to any route under `/(dashboard)/` without a session redirect to `/login`.
- Requests to `/login` or `/register` with a valid session redirect to `/dashboard`.
- Session cookie is refreshed on every request (Supabase SSR requirement).
- The auth callback route (`/auth/callback` or `/(auth)/callback`) is excluded from the redirect guard.
- The middleware matcher does not run on static assets (`_next/static`, `_next/image`, `favicon.ico`).

**Testing:**
- Manual: Navigate to `/dashboard` while logged out → redirected to `/login`.
- Manual: Navigate to `/login` while logged in → redirected to `/dashboard`.

---

### T1.4 — Shared TypeScript types

**Description:** Create the cross-feature shared types used throughout the application.

**Dependencies:** T1.1.

**Files to create:**
- `lib/types/common.ts`
- `lib/types/api.ts`
- `lib/constants.ts`

**Acceptance criteria:**
- `common.ts` exports `Result<T>` type: `{ data: T; error: null } | { data: null; error: string }`.
- `api.ts` exports response shapes for the standard API response envelope.
- `constants.ts` exports `PLATFORM_SLUGS` as a `const` object and `PlatformSlug` as a derived union type.
- All files pass TypeScript strict-mode compilation with no errors.

**Testing:** TypeScript compilation check (`tsc --noEmit`).

---

## Phase 2 — Design System and Layout Shell

### T2.1 — Base UI components

**Description:** Build the shared primitive components used across all features. These have no business logic.

**Dependencies:** T1.4.

**Files to create:**
- `components/ui/Button.tsx`
- `components/ui/Input.tsx`
- `components/ui/Card.tsx`
- `components/ui/Badge.tsx`
- `components/ui/Skeleton.tsx`
- `components/ui/Toast.tsx` (or use a lightweight toast hook)

**Acceptance criteria:**
- Each component is a typed React Server Component or Client Component as appropriate.
- `Button` supports `variant` (`primary`, `secondary`, `destructive`), `size` (`sm`, `md`, `lg`), and `disabled` states.
- `Input` supports `label`, `error`, `type`, and forwards all standard input props.
- `Card` renders a rounded bordered container with an optional header slot.
- `Badge` supports `variant` for severity/status coloring.
- `Skeleton` renders a pulsing placeholder at any given width/height.
- All components are accessible (correct ARIA roles, focus management).
- Styled with Tailwind utility classes only. No inline styles.

**Testing:** Visual inspection in the browser. No automated tests for pure presentational components.

---

### T2.2 — Dashboard layout shell

**Description:** Create the authenticated route group layout with sidebar navigation and top bar.

**Dependencies:** T2.1.

**Files to create:**
- `app/(dashboard)/layout.tsx`
- `components/layout/Sidebar.tsx`
- `components/layout/TopNav.tsx`
- `components/layout/PageHeader.tsx`

**Acceptance criteria:**
- `app/(dashboard)/layout.tsx` checks for a valid session server-side and passes user data to child components via layout context or props.
- `Sidebar.tsx` lists navigation items: Dashboard, Problems, Platforms, Analytics, Settings.
- Active navigation item is highlighted using the current route.
- Sidebar is responsive: collapses to a hamburger on mobile.
- `TopNav.tsx` shows the user's display name and a logout button.
- Logout clears the session and redirects to `/`.

**Testing:**
- Manual: Confirm layout renders correctly on desktop and mobile viewports.
- Manual: Confirm logout button clears session and redirects.

---

## Phase 3 — Supabase Setup

### T3.1 — Supabase CLI and project initialization

**Description:** Initialize the Supabase CLI project configuration so migrations can be authored locally.

**Dependencies:** None (can run in parallel with Phase 1).

**Files to create:**
- `supabase/config.toml` (via `supabase init`)

**Acceptance criteria:**
- `supabase init` succeeds and creates `supabase/config.toml`.
- `supabase start` starts a local Supabase instance without errors.
- The local Supabase Studio is accessible at the URL printed by `supabase start`.

**Testing:** `supabase status` shows all services as running.

---

### T3.2 — Initial database migrations

**Description:** Write the SQL migrations that create all five tables, triggers, indexes, and RLS policies as specified in `design.md`.

**Dependencies:** T3.1.

**Files to create:**
- `supabase/migrations/20261227000000_initial_schema.sql`
- `supabase/migrations/20261227000001_seed_platforms.sql`

**Acceptance criteria:**
- Migration 1 creates: `profiles`, `connected_platform_accounts`, `solved_problems`, `sync_history`, plus `set_updated_at()` trigger function and `handle_new_user()` trigger function.
- Migration 2 seeds the `platforms` table with the five platform records (leetcode, geeksforgeeks, codeforces, hackerrank, other).
- `supabase db reset` applies both migrations cleanly with no errors.
- All `CHECK` constraints, `UNIQUE` constraints, and foreign keys are present and correctly defined.
- RLS is enabled on `profiles`, `connected_platform_accounts`, `solved_problems`, `sync_history`.
- All RLS policies from `design.md` Section 1 are applied.
- All indexes from `design.md` Section 1 are created.

**Testing:**
- Run `supabase db reset` and verify no migration errors.
- Manually test one RLS policy: insert a row as user A, then query as user B → 0 rows returned.

---

### T3.3 — Supabase type generation

**Description:** Generate TypeScript types from the Supabase schema and add them to the project.

**Dependencies:** T3.2.

**Files to create:**
- `lib/types/database.ts` (generated by Supabase CLI, do not hand-edit)

**Acceptance criteria:**
- `supabase gen types typescript --local > lib/types/database.ts` runs without errors.
- Generated file exports a `Database` type that reflects all five tables.
- `lib/supabase/server.ts` and `lib/supabase/browser.ts` are updated to pass `Database` as the generic type parameter to `createServerClient`/`createBrowserClient`.
- TypeScript compilation passes with the generated types.

**Testing:** `tsc --noEmit` passes.

---

## Phase 4 — Authentication

### T4.1 — Registration page and Server Action

**Description:** Build the registration form and the Server Action that calls Supabase Auth.

**Dependencies:** T1.2, T2.1, T3.2.

**Files to create:**
- `app/(auth)/register/page.tsx`
- `features/auth/components/RegisterForm.tsx`
- `features/auth/actions.ts` (or extend with `register` action)
- `lib/validations/auth.ts` (register schema)

**Acceptance criteria:**
- Form fields: email, password, confirm password.
- Zod schema validates: email format, password ≥ 8 characters, passwords match.
- On success: Supabase sends a verification email; user sees a "check your email" message.
- On failure: inline field errors are displayed, not a generic toast.
- Form is a Client Component; the Server Action is called via `useActionState`.
- After successful registration, a `profiles` row is created automatically via the DB trigger (T3.2).
- Visiting `/register` while logged in redirects to `/dashboard`.

**Testing:**
- Unit test: Zod schema rejects short password, mismatched passwords, invalid email.
- Manual: Register with a real email → verify email arrives → verify profile row exists in DB.

---

### T4.2 — Login page and Server Action

**Description:** Build the login form.

**Dependencies:** T1.2, T2.1, T3.2.

**Files to create:**
- `app/(auth)/login/page.tsx`
- `features/auth/components/LoginForm.tsx`
- Extend `features/auth/actions.ts` with `login` action
- Extend `lib/validations/auth.ts` with login schema

**Acceptance criteria:**
- Form fields: email, password.
- On success: session cookie set, redirect to `/dashboard`.
- On failure (wrong credentials): clear error message shown.
- Zod schema validates email format and non-empty password.
- Visiting `/login` while logged in redirects to `/dashboard` (enforced by middleware).

**Testing:**
- Unit test: login Zod schema.
- Manual: login with correct credentials → land on dashboard.
- Manual: login with wrong password → error message displayed.

---

### T4.3 — Auth callback route

**Description:** Create the callback handler for email verification links.

**Dependencies:** T1.2.

**Files to create:**
- `app/(auth)/callback/route.ts`

**Acceptance criteria:**
- Handles the `code` query parameter from Supabase email links.
- Calls `supabase.auth.exchangeCodeForSession(code)`.
- On success: redirects to `/dashboard`.
- On failure: redirects to `/login?error=auth_callback_failed`.
- Route is excluded from the auth middleware redirect guard.

**Testing:**
- Manual: click email verification link → land on dashboard.

---

## Phase 5 — Database and Security Hardening

### T5.1 — Profile setup flow

**Description:** After first login, if the user has not set a username, redirect them to a profile completion screen before accessing the dashboard.

**Dependencies:** T3.2, T4.1, T4.2.

**Files to create:**
- `app/(dashboard)/settings/page.tsx`
- `features/profile/components/ProfileSettingsForm.tsx`
- `features/profile/services/profile.service.ts`
- `lib/validations/profile.ts`

**Acceptance criteria:**
- `profile.service.ts` exports `getProfile(userId)`, `updateProfile(userId, data)`.
- Settings form allows updating: `username`, `display_name`, `bio`, `timezone`, `is_public`.
- Zod schema validates username format (3–30 chars, `[a-zA-Z_][a-zA-Z0-9_]*`), display name length, bio length.
- Duplicate username returns a clear error (Postgres unique violation → user-friendly message).
- Timezone field is a select/combobox with IANA timezone options.
- Form is pre-populated with existing profile data.
- Dashboard layout checks for a null `username`; if null, shows a banner prompting the user to complete their profile.

**Testing:**
- Unit test: profile Zod schema (invalid username formats, too short, starts with digit).
- Manual: set username → username appears in public profile URL.
- Manual: attempt duplicate username → error shown.

---

### T5.2 — Row Level Security audit

**Description:** Verify every table has correct RLS policies by writing integration tests against the local Supabase instance.

**Dependencies:** T3.2.

**Files to create:**
- `supabase/tests/rls.test.sql` (or equivalent integration test)

**Acceptance criteria:**
- User A cannot read User B's `solved_problems`.
- User A cannot read User B's `connected_platform_accounts`.
- User A cannot read User B's `sync_history`.
- User B can read User A's `profiles` row only if `is_public = true`.
- Unauthenticated requests return empty results for all user-owned tables (not an error; just no rows).
- Service role can read all rows from all tables (expected; used for background jobs).

**Testing:** Integration tests against local Supabase using `supabase db test` or Vitest with a Supabase test client.

---

## Phase 6 — Manual Problem Tracking

### T6.1 — Problem service

**Description:** Implement the server-side service for CRUD operations on `solved_problems`.

**Dependencies:** T3.3.

**Files to create:**
- `features/problems/services/problems.service.ts`

**Acceptance criteria:**
- Exports: `getProblems(userId, filters)`, `createProblem(userId, data)`, `updateProblem(userId, id, data)`, `deleteProblem(userId, id)`.
- `userId` is always passed explicitly; never read from request context inside the service.
- `createProblem` returns a `409 ConflictError` (typed) if a duplicate exists and `force` is not set.
- `updateProblem` returns a `403 ForbiddenError` if the row's `source = 'sync'`.
- `deleteProblem` returns a `403 ForbiddenError` if the row's `source = 'sync'`.
- All methods use the Supabase client with the authenticated user's session (no service role key needed; RLS handles ownership).

**Testing:**
- Unit tests: mock Supabase client, test each function's behavior including error branches.
- Integration test: create a problem as user A, verify user B cannot read it via the service.

---

### T6.2 — Problem API route handlers

**Description:** Wire the problem service to HTTP route handlers.

**Dependencies:** T6.1.

**Files to create:**
- `app/api/problems/route.ts` (GET, POST)
- `app/api/problems/[id]/route.ts` (PATCH, DELETE)
- `lib/validations/problem.ts`

**Acceptance criteria:**
- `GET /api/problems` returns the user's problems with optional filters; uses `Result<T>` response envelope.
- `POST /api/problems` validates body with Zod, calls service, returns `201` on success.
- `POST /api/problems` returns `409` with a clear message if a duplicate is detected (`force` not set).
- `POST /api/problems` with `{ ..., force: true }` bypasses the duplicate check.
- `PATCH /api/problems/[id]` validates body, calls service, returns `403` for sync problems.
- `DELETE /api/problems/[id]` returns `403` for sync problems.
- All handlers derive `user_id` from the session, never from the request body.
- All handlers return `401` if no session is present.

**Testing:**
- Unit test: each route handler with mocked service.
- Manual: test via `curl` or a REST client.

---

### T6.3 — Manual problem entry UI

**Description:** Build the UI for viewing, adding, editing, and deleting manual problems.

**Dependencies:** T6.2, T2.1.

**Files to create:**
- `app/(dashboard)/problems/page.tsx`
- `app/(dashboard)/problems/new/page.tsx`
- `features/problems/components/ProblemList.tsx`
- `features/problems/components/ProblemCard.tsx`
- `features/problems/components/AddProblemForm.tsx`

**Acceptance criteria:**
- Problem list shows title, platform, difficulty badge, solved date, and source label (manual vs synced).
- "Add Problem" button navigates to the form page.
- Form validates all fields client-side before submission (same Zod schema via shared validator).
- Duplicate warning shows inline before submitting; user must click "Add anyway" to proceed.
- Synced problems show a lock icon; Edit and Delete are not available for them.
- Edit and Delete actions on manual problems call the API and update the list optimistically.
- Pagination or infinite scroll for large problem lists.

**Testing:**
- Manual: add a problem → appears in list.
- Manual: attempt duplicate → warning shown.
- Manual: edit and delete a manual problem.
- Manual: synced problem does not show edit/delete.

---

## Phase 7 — Streak Calculation Engine

### T7.1 — Pure streak calculation functions

**Description:** Implement `computeCurrentStreak` and `computeLongestStreak` as pure, thoroughly tested functions.

**Dependencies:** T1.4, T1.5.

**Files to create:**
- `features/streak/streak.ts`
- `features/streak/streak.test.ts`

**Acceptance criteria:**
- `computeCurrentStreak(activeDates, timezone, now)` satisfies all rules in requirements E2.
- `computeLongestStreak(activeDates)` satisfies requirement E3.
- `now` is an injected parameter, not `new Date()` inside the function.
- Both functions handle the empty array case.
- Both functions operate on `Date` objects representing calendar dates; they do not perform timezone conversion internally.

**Testing (all must pass as unit tests):**
- Empty dates → current streak = 0, longest streak = 0.
- Single date = today → current streak = 1, longest streak = 1.
- Single date = yesterday → current streak = 1 (streak alive), longest streak = 1.
- Single date = 2 days ago → current streak = 0, longest streak = 1.
- 7 consecutive dates ending today → current streak = 7, longest = 7.
- 7 consecutive dates ending yesterday → current streak = 7.
- Gap on day 4 of a 7-day run → current streak reflects the more recent run, longest = max of both.
- Same date appears twice in input → treated as one active day (input must be pre-deduplicated).
- Activity crossing Dec 31 / Jan 1 → streak correctly spans year boundary.
- DST day (23-hour day): streak does not break across the missing hour.
- DST day (25-hour day): streak does not double-count the repeated hour.

---

### T7.2 — Streak service and API endpoint

**Description:** Build the data-fetching layer that feeds the streak calculator.

**Dependencies:** T7.1, T3.3.

**Files to create:**
- `features/streak/services/streak.service.ts`
- `app/api/streak/route.ts`

**Acceptance criteria:**
- `streak.service.ts` queries `SELECT DISTINCT solved_date FROM solved_problems WHERE user_id = $1 ORDER BY solved_date ASC`.
- It fetches the user's `timezone` from their `profiles` row.
- Converts each `solved_date` string (Postgres returns `DATE` as `"YYYY-MM-DD"`) to a `Date` object using `parseISO()` from `date-fns`. Do not apply any timezone conversion here — `solved_date` already encodes the user's local date; `parseISO` produces midnight UTC which is numerically correct for calendar-day comparison. See `design.md` Section 3.3 for the full explanation.
- The array passed to `computeCurrentStreak` is sorted ascending (oldest first for `computeLongestStreak`; `computeCurrentStreak` processes descending but the service may sort appropriately before calling each function, or the pure functions may document their own sort expectations clearly).
- Passes the deduped, converted date array to the pure functions from T7.1.
- `GET /api/streak` returns `{ data: { current_streak, longest_streak, total_solved, last_active_date } }`.
- Returns `401` if no session.

**Testing:**
- Integration test: insert known problem records for a test user, call the service, verify correct streak values.

---

### T7.3 — Streak UI components

**Description:** Build the streak display components for the dashboard.

**Dependencies:** T7.2, T2.1.

**Files to create:**
- `features/streak/components/StreakCounter.tsx`
- `features/streak/components/StreakSummary.tsx`

**Acceptance criteria:**
- `StreakCounter` shows current streak prominently with a flame icon (Lucide).
- `StreakSummary` shows current streak, longest streak, and total problems solved.
- Both are Server Components that fetch streak data server-side.
- Loading state uses a `Skeleton` component.
- Zero state (no activity) shows a helpful prompt, not a blank screen.

**Testing:** Manual visual inspection; Skeleton visible during load.

---

## Phase 8 — Contribution Heatmap

### T8.1 — Heatmap data computation

**Description:** Implement the function that builds the 52-week heatmap grid from activity data.

**Dependencies:** T1.4, T1.5.

**Files to create:**
- `features/heatmap/heatmap.ts`
- `features/heatmap/heatmap.test.ts`

**Acceptance criteria:**
- `buildHeatmapData(problems, timezone, today)` returns a flat array of `{ date: string, count: number }` for every calendar day in the last 364 days (52 weeks × 7 days).
- Days with no activity have `count: 0`; they are still included in the output.
- Counts are aggregated per calendar date in the user's timezone.
- The output is ordered chronologically (oldest first).
- `today` is injected for testability.

**Testing:**
- Unit test: input 3 problems on the same date → `count = 3` for that date.
- Unit test: input no problems → all counts are 0.
- Unit test: input problems outside the 364-day window → they do not appear.
- Unit test: input a problem exactly 364 days ago → it appears.
- Unit test: input a problem exactly 365 days ago → it does not appear.

---

### T8.2 — Heatmap API endpoint

**Description:** Build the data endpoint that serves pre-aggregated heatmap data to the client.

**Dependencies:** T8.1, T3.3.

**Files to create:**
- `app/api/analytics/heatmap/route.ts`

**Acceptance criteria:**
- Fetches the user's `timezone` from `profiles` before computing the date boundary.
- Computes `todayLocal` as the user's current local date using `date-fns-tz`.
- Computes `cutoffDate` as `subDays(todayLocal, 363)` (364 days inclusive: today + 363 prior days).
- Queries `solved_problems` with `WHERE user_id = $1 AND solved_date >= $2` using the computed `cutoffDate` string (`"YYYY-MM-DD"` format), **not** `NOW() - INTERVAL '364 days'` (which is a UTC boundary and would be wrong for users in non-UTC timezones).
- Passes raw data through `buildHeatmapData`.
- Returns `{ data: Array<{ date: string, count: number }> }`.
- Returns `401` if no session.

---

### T8.3 — Heatmap component

**Description:** Build the GitHub-style contribution grid component.

**Dependencies:** T8.2, T2.1.

**Files to create:**
- `features/heatmap/components/ContributionHeatmap.tsx`

**Acceptance criteria:**
- Renders a 52-column × 7-row SVG or CSS grid.
- Color intensity has at least 5 levels: 0, 1–2, 3–4, 5–7, 8+ problems.
- Tooltip on hover shows the date and count.
- Week labels (Mon, Wed, Fri) on the y-axis; month labels on the x-axis.
- Colorblind accessible: tooltip always shows exact count; a legend is visible.
- Renders correctly on mobile (scrollable or scaled).
- Uses `'use client'` because tooltips require hover state.

**Testing:**
- Manual: heatmap renders with correct colors for known data.
- Manual: tooltip shows correct date and count.

---

## Phase 9 — Platform Integrations

### T9.1 — Platform adapter interface and error types

**Description:** Define the adapter contract and shared error types that all adapters will implement.

**Dependencies:** T1.4.

**Files to create:**
- `features/sync/adapters/adapter.interface.ts`
- `features/sync/types.ts`

**Acceptance criteria:**
- `IPlatformAdapter` interface is defined exactly as in `design.md` Section 5.
- `RawSubmission` type is defined with all required fields.
- `PlatformUnavailableError` class extends `Error` with `name` set to `'PlatformUnavailableError'`.
- `SyncResult` type is defined: `{ imported: number; skipped: number; errors: string[] }`.
- All types compile with no errors.

---

### T9.2 — Codeforces adapter

**Description:** Implement the Codeforces adapter using the official API.

**Dependencies:** T9.1.

**Files to create:**
- `features/sync/adapters/codeforces.adapter.ts`
- `features/sync/adapters/codeforces.adapter.test.ts`

**Acceptance criteria:**
- Calls `https://codeforces.com/api/user.status?handle={handle}`.
- Filters to only `verdict: "OK"` submissions.
- Maps each submission to `RawSubmission` with:
  - `externalSubmissionId = String(submission.id)`
  - `problemTitle = submission.problem.name`
  - `problemUrl = "https://codeforces.com/contest/{contestId}/problem/{index}"` (if available)
  - `solvedAtUtc = new Date(submission.creationTimeSeconds * 1000)`
  - `difficulty = null` (Codeforces uses ratings, not easy/medium/hard)
- Returns only accepted submissions (`verdict === 'OK'`).
- Handles HTTP errors with retry (up to 3 attempts, exponential backoff starting at 1s).
- Throws `PlatformUnavailableError` on persistent failure or non-200 response.
- Never writes to the database.

**Testing:**
- Unit test with mocked `fetch`: verify correct mapping of a sample API response.
- Unit test: verify non-OK verdicts are filtered out.
- Unit test: verify `PlatformUnavailableError` is thrown on a simulated 503 response.

---

### T9.3 — Stub adapters for unimplemented platforms

**Description:** Create stub adapters for LeetCode, GeeksforGeeks, and HackerRank that throw `PlatformUnavailableError` with a clear message.

**Dependencies:** T9.1.

**Files to create:**
- `features/sync/adapters/leetcode.adapter.ts`
- `features/sync/adapters/geeksforgeeks.adapter.ts`
- `features/sync/adapters/hackerrank.adapter.ts`

**Acceptance criteria:**
- Each implements `IPlatformAdapter`.
- Each throws `PlatformUnavailableError` immediately with a message like `"LeetCode sync is not yet available. Please add problems manually."`.
- No network calls are made.

---

### T9.4 — Sync service

**Description:** Implement the orchestration layer that runs an adapter, handles deduplication, and persists results.

**Dependencies:** T9.2, T9.3, T3.3.

**Files to create:**
- `features/sync/services/sync.service.ts`

**Acceptance criteria:**
- `runSync(userId, connectedAccountId)`:
  1. Fetches the `connected_platform_accounts` row; verifies it belongs to `userId`.
  2. Sets `sync_status = 'syncing'` on the account.
  3. Inserts a `sync_history` row with `status = 'running'`.
  4. Instantiates the correct adapter for `platform_slug`.
  5. Calls `adapter.fetchSubmissions(account)`.
  6. Converts each `RawSubmission.solvedAtUtc` to a local date using the user's timezone.
  7. Bulk-inserts into `solved_problems` using `INSERT ... ON CONFLICT DO NOTHING`.
  8. Updates `sync_history` with `status`, `records_imported`, `records_skipped`, `finished_at`.
  9. Updates `connected_platform_accounts` with final `sync_status` and `last_synced_at`.
- Uses the service role key for the bulk insert (bypasses RLS; this runs server-side only).
- Returns a `SyncResult`.
- Catches `PlatformUnavailableError` and records it in `sync_history`; does not rethrow to the Route Handler as a 500.

**Testing:**
- Integration test: run sync with mocked Codeforces adapter; verify correct rows in `solved_problems`.
- Integration test: run sync twice with the same data; verify no duplicate rows.
- Unit test: `PlatformUnavailableError` results in a `sync_history` row with `status = 'error'`.

---

### T9.5 — Sync API route and platform management UI

**Description:** Wire the sync service to the API and build the platform connections UI.

**Dependencies:** T9.4, T2.1.

**Files to create:**
- `app/api/platforms/route.ts` (GET supported platforms)
- `app/api/platforms/connected/route.ts` (GET, POST)
- `app/api/platforms/connected/[id]/route.ts` (DELETE)
- `app/api/platforms/connected/[id]/sync/route.ts` (POST)
- `features/platforms/services/platforms.service.ts`
- `features/platforms/components/PlatformList.tsx`
- `features/platforms/components/ConnectPlatformCard.tsx`
- `app/(dashboard)/platforms/page.tsx`
- `lib/validations/platform.ts`

**Acceptance criteria:**
- `POST /api/platforms/connected/[id]/sync` enforces a 15-minute rate limit per account.
- Returns `429` if the rate limit is hit, with a `Retry-After` header.
- Platform connection form validates that the platform slug is one of the known values.
- UI shows each connected account with: platform icon, username, sync status badge, last synced time, and a Sync button.
- Sync button is disabled while `sync_status = 'syncing'`.
- After sync completes, the page refreshes the account status.

**Testing:**
- Manual: connect a Codeforces account → sync → problems appear in the problem list.
- Manual: sync within 15 minutes → 429 shown with time remaining.

---

## Phase 10 — Public Profiles and Privacy

### T10.1 — Public profile page

**Description:** Build the public profile page at `/u/[username]`.

**Dependencies:** T7.2, T8.2, T5.1.

**Files to create:**
- `app/u/[username]/page.tsx`
- `features/profile/components/PublicProfile.tsx`
- `features/profile/services/profile.service.ts` (extend with `getPublicProfile`)

**Acceptance criteria:**
- Fetches profile by username; returns `404` page if `is_public = false` or username does not exist.
- Server Component; no client-side data fetching.
- Displays: display name, current streak, longest streak, total problems solved, heatmap, and platform breakdown.
- Does not expose email, notes, or any private data.
- The data query explicitly selects only the approved public columns (not `SELECT *`).
- Page is accessible to unauthenticated visitors.
- Page metadata (`<title>`, `<meta description>`) reflects the user's display name.

**Testing:**
- Manual: visit public profile URL while logged out → data displayed.
- Manual: set profile to private → `/u/[username]` returns 404.
- Manual: set profile to public → page visible again.

---

### T10.2 — Privacy settings

**Description:** Ensure the `is_public` toggle in settings correctly controls profile visibility and that RLS enforces it.

**Dependencies:** T5.1, T10.1, T5.2.

**Acceptance criteria:**
- Toggling `is_public` in settings updates the `profiles` table immediately.
- The public profile page reflects the change on next load (no stale cache).
- RLS audit (from T5.2) confirms that `is_public = false` profiles are not readable by other authenticated users either (not just anonymous visitors).

**Testing:**
- Integration test: query `profiles` as a different user where `is_public = false` → no rows returned.
- Manual: toggle and verify the public URL behavior.

---

## Phase 11 — Analytics

### T11.1 — Analytics service

**Description:** Implement the server-side aggregation queries for the analytics charts.

**Dependencies:** T3.3.

**Files to create:**
- `features/analytics/services/analytics.service.ts`
- `app/api/analytics/summary/route.ts`

**Acceptance criteria:**
- `getDailySummary(userId, days = 30)`: returns `{ date, count }[]` for the last N days.
- `getWeeklySummary(userId, weeks = 12)`: returns `{ week_start, count }[]` for the last N weeks.
- `getMonthlySummary(userId, months = 12)`: returns `{ month, count }[]` for the last N months.
- `getPlatformBreakdown(userId)`: returns `{ platform_slug, count }[]` for all time.
- `GET /api/analytics/summary` returns all four datasets in a single response.

**Testing:**
- Integration test: insert known data → verify correct aggregations.

---

### T11.2 — Analytics UI

**Description:** Build the charts page using Recharts.

**Dependencies:** T11.1, T2.1.

**Files to create:**
- `app/(dashboard)/analytics/page.tsx`
- `features/analytics/components/DailyChart.tsx`
- `features/analytics/components/WeeklyChart.tsx`
- `features/analytics/components/MonthlyChart.tsx`
- `features/analytics/components/PlatformBreakdown.tsx`

**Acceptance criteria:**
- Each chart uses Recharts; components are `'use client'`.
- Data is fetched server-side in the page Server Component and passed as props to chart components.
- Page has a tab or toggle to switch between daily, weekly, and monthly views.
- Platform breakdown renders as a bar or pie chart with platform labels.
- Charts have axis labels, tooltips, and a legend.
- Loading state uses `Skeleton` components.
- Zero-data state shows a prompt to log problems.

**Testing:** Manual visual inspection with both populated and empty data states.

---

## Phase 12 — Testing

> Vitest is configured in T1.5. This phase contains the final test suite completeness checks that are run after all feature phases are done.

### T12.1 — Streak logic test suite completeness

**Description:** Ensure all edge cases in `streak.test.ts` (from T7.1) have been written and pass.

**Dependencies:** T7.1, T1.5.

**Acceptance criteria:**
All test cases enumerated in T7.1 and in requirements E7 are implemented and passing.

---

### T12.2 — Heatmap logic test suite completeness

**Description:** Ensure all edge cases in `heatmap.test.ts` (from T8.1) have been written and pass.

**Dependencies:** T8.1, T1.5.

**Acceptance criteria:**
All test cases enumerated in T8.1 are implemented and passing.

---

### T12.3 — Zod schema test suite

**Description:** Confirm all Zod schemas have tests for valid and invalid inputs.

**Dependencies:** T1.5.

**Files:**
- `lib/validations/auth.test.ts`
- `lib/validations/problem.test.ts`
- `lib/validations/profile.test.ts`
- `lib/validations/platform.test.ts`

**Acceptance criteria:**
- Each schema has at least one test for a valid input and one for each distinct validation rule that can fail.

---

## Phase 13 — Deployment

### T13.1 — Vercel project setup

**Description:** Connect the repository to Vercel and configure environment variables.

**Dependencies:** All prior phases complete.

**Acceptance criteria:**
- Vercel project is linked to the GitHub repository.
- Production environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`) are set in the Vercel dashboard for the production environment.
- Preview deployments use a separate Supabase project or branch with its own variables.
- `npm run build` succeeds locally with no TypeScript errors and no ESLint errors before the first deploy.

---

### T13.2 — Production Supabase setup

**Description:** Apply all migrations to the production Supabase project.

**Dependencies:** T3.2, T13.1.

**Acceptance criteria:**
- `supabase db push` applies all migrations to the production database without errors.
- RLS policies are confirmed active on the production database.
- The `handle_new_user` trigger is active and creates a `profiles` row on first user registration.

---

### T13.3 — Production smoke test

**Description:** Verify the production deployment works end-to-end.

**Acceptance criteria:**
- Register a new user on the production URL.
- Verification email is received.
- Login works; dashboard loads.
- Add a manual problem; it appears in the problem list.
- Streak and heatmap update to reflect the new problem.
- Connect a Codeforces account and run a sync; imported problems appear.
- Set profile to public and verify `/u/[username]` is accessible without login.

---

## Dependency Graph Summary

```
Phase 1 (Foundation incl. T1.5 Vitest) ───────────────┐
Phase 2 (UI Shell)       depends on Phase 1             │
Phase 3 (Supabase)       independent of Phase 1–2       │
Phase 4 (Auth)           depends on Phase 1, 2, 3       │
Phase 5 (DB Security)    depends on Phase 3, 4          │
Phase 6 (Problems)       depends on Phase 3, 5          │
Phase 7 (Streak)         depends on Phase 6, T1.5       │
Phase 8 (Heatmap)        depends on Phase 6, T1.5       │
Phase 9 (Sync)           depends on Phase 6             │
Phase 10 (Profiles)      depends on Phase 7, 8, 9       │
Phase 11 (Analytics)     depends on Phase 6             │
Phase 12 (Testing)       depends on Phase 7, 8, T1.5   │
Phase 13 (Deployment)    depends on all                 ┘
```

**Recommended first implementation task: T1.5 → T1.1 → T1.2 → T3.1 in parallel with T2.1.**
Vitest (T1.5) is listed first because every subsequent phase that creates `.test.ts` files depends on it being present.
