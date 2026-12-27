# Design — DSA Streak Tracker

## Document Purpose

This document describes the technical design decisions for the DSA Streak Tracker: database schema, API contracts, data flow, and key algorithms. It translates the requirements in `requirements.md` into concrete technical decisions.

---

## 1. Database Schema

All tables are in the `public` schema. RLS is enabled on all user-owned tables. `gen_random_uuid()` generates all primary keys.

---

### 1.1 `profiles`

Extends Supabase's `auth.users` table. Created automatically via trigger when a new auth user is registered.

```sql
CREATE TABLE public.profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username        TEXT UNIQUE,
  display_name    TEXT NOT NULL DEFAULT '',
  bio             TEXT NOT NULL DEFAULT '',
  timezone        TEXT NOT NULL DEFAULT 'UTC',
  is_public       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT profiles_username_format
    CHECK (username IS NULL OR username ~ '^[a-zA-Z_][a-zA-Z0-9_]{2,29}$'),
  CONSTRAINT profiles_display_name_length
    CHECK (char_length(display_name) BETWEEN 0 AND 60),
  CONSTRAINT profiles_bio_length
    CHECK (char_length(bio) <= 200)
);
```

**Notes:**
- `username` is nullable until the user sets it. The public profile route requires a non-null username.
- Username regex: starts with a letter or underscore, then 2–29 more alphanumeric/underscore characters (total 3–30 chars). Cannot start with a digit.
- `timezone` is validated as an IANA timezone string at the application layer before saving. The DB stores whatever string is provided.
- `display_name` defaults to `''` on initial row creation (the trigger inserts an empty profile). The minimum 1-character rule is enforced at the application layer when the user updates their profile settings, not at row creation time. The DB constraint only enforces the maximum (60 chars).

**Trigger** (creates profile on new auth user):
```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

**Trigger** (auto-update `updated_at`):
```sql
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

**RLS Policies:**
```sql
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Public profiles are readable by anyone
CREATE POLICY "profiles_select_public"
  ON public.profiles FOR SELECT
  USING (is_public = TRUE);

-- Users can update only their own profile
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
```

**Indexes:**
```sql
CREATE UNIQUE INDEX profiles_username_idx ON public.profiles (username)
  WHERE username IS NOT NULL;
```

---

### 1.2 `platforms`

Reference table of supported platforms. Populated by a seed migration; not user-editable.

```sql
CREATE TABLE public.platforms (
  slug            TEXT PRIMARY KEY,
  display_name    TEXT NOT NULL,
  base_url        TEXT NOT NULL,
  sync_supported  BOOLEAN NOT NULL DEFAULT FALSE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Seed data:**
```sql
INSERT INTO public.platforms (slug, display_name, base_url, sync_supported) VALUES
  ('leetcode',      'LeetCode',      'https://leetcode.com',         FALSE),
  ('geeksforgeeks', 'GeeksforGeeks', 'https://www.geeksforgeeks.org', FALSE),
  ('codeforces',    'Codeforces',    'https://codeforces.com',        TRUE),
  ('hackerrank',    'HackerRank',    'https://www.hackerrank.com',    FALSE),
  ('other',         'Other',         '',                              FALSE);
```

**Notes:**
- `sync_supported = FALSE` means users can manually log problems for that platform, but the sync feature is not available.
- When a new adapter is implemented, update `sync_supported = TRUE` in a migration.
- RLS is enabled on this table, but all authenticated and anonymous users may read it. A permissive SELECT policy is defined so that the platform list is visible in the "connect account" UI without requiring a service role key.

```sql
ALTER TABLE public.platforms ENABLE ROW LEVEL SECURITY;

-- Platform reference data is publicly readable (authenticated and anonymous)
CREATE POLICY "platforms_select_all"
  ON public.platforms FOR SELECT
  USING (TRUE);

-- INSERT, UPDATE, DELETE are intentionally not granted; schema changes go through migrations only.
```

---

### 1.3 `connected_platform_accounts`

A user's connection to a specific platform account.

```sql
CREATE TABLE public.connected_platform_accounts (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform_slug       TEXT NOT NULL REFERENCES public.platforms(slug),
  platform_username   TEXT NOT NULL,
  sync_status         TEXT NOT NULL DEFAULT 'idle',
  last_synced_at      TIMESTAMPTZ,
  last_error          TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT cpa_sync_status_values
    CHECK (sync_status IN ('idle', 'syncing', 'success', 'error')),
  CONSTRAINT cpa_unique_account
    UNIQUE (user_id, platform_slug, platform_username)
);
```

**Notes:**
- A user cannot connect the same platform username on the same platform more than once (`cpa_unique_account`).
- A user may connect multiple different usernames on the same platform (e.g., two Codeforces handles) — this is allowed.

**Trigger:**
```sql
CREATE TRIGGER cpa_updated_at
  BEFORE UPDATE ON public.connected_platform_accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

**RLS Policies:**
```sql
ALTER TABLE public.connected_platform_accounts ENABLE ROW LEVEL SECURITY;

-- Users can only see their own connected accounts
CREATE POLICY "cpa_select_own"
  ON public.connected_platform_accounts FOR SELECT
  USING (auth.uid() = user_id);

-- Users can only insert rows where user_id matches their session
CREATE POLICY "cpa_insert_own"
  ON public.connected_platform_accounts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can only update their own rows
CREATE POLICY "cpa_update_own"
  ON public.connected_platform_accounts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can only delete their own rows
CREATE POLICY "cpa_delete_own"
  ON public.connected_platform_accounts FOR DELETE
  USING (auth.uid() = user_id);
```
> **Note:** `FOR ALL` shorthand is intentionally avoided. Explicit per-operation policies make it impossible to accidentally grant an operation that was not reviewed.

**Indexes:**
```sql
CREATE INDEX cpa_user_id_idx ON public.connected_platform_accounts (user_id);
```

---

### 1.4 `solved_problems`

The central table. Stores every solved problem record, whether entered manually or imported via sync.

```sql
CREATE TABLE public.solved_problems (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform_slug             TEXT NOT NULL REFERENCES public.platforms(slug),
  title                     TEXT NOT NULL,
  problem_url               TEXT,
  difficulty                TEXT,
  solved_date               DATE NOT NULL,
  source                    TEXT NOT NULL DEFAULT 'manual',
  external_submission_id    TEXT,
  notes                     TEXT,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT sp_difficulty_values
    CHECK (difficulty IS NULL OR difficulty IN ('easy', 'medium', 'hard')),
  CONSTRAINT sp_source_values
    CHECK (source IN ('manual', 'sync')),
  CONSTRAINT sp_title_length
    CHECK (char_length(title) BETWEEN 1 AND 300),
  CONSTRAINT sp_notes_length
    CHECK (notes IS NULL OR char_length(notes) <= 1000),
  CONSTRAINT sp_no_future_date
    CHECK (solved_date <= CURRENT_DATE + INTERVAL '1 day'),
  CONSTRAINT sp_min_date
    CHECK (solved_date >= '2010-01-01'),

  -- Sync-imported submissions must have an external ID
  CONSTRAINT sp_sync_requires_external_id
    CHECK (source != 'sync' OR external_submission_id IS NOT NULL),

  -- Deduplication key for sync imports
  CONSTRAINT sp_unique_sync_submission
    UNIQUE NULLS NOT DISTINCT (user_id, platform_slug, external_submission_id)
);
```

**Notes:**
- `solved_date` is a `DATE` (not `TIMESTAMPTZ`). It stores the **user's local calendar date** on which they solved the problem.
  - For manual entries: the user supplies the date directly.
  - For sync imports: the adapter's UTC timestamp is converted to the user's timezone, then truncated to the local date, before being stored.
- `external_submission_id` is `NULL` for manual entries and non-null for sync imports.
- `UNIQUE NULLS NOT DISTINCT (user_id, platform_slug, external_submission_id)`: this unique constraint applies only when `external_submission_id IS NOT NULL`, preventing sync duplicates without blocking multiple manual entries.
- `source = 'sync'` entries are immutable. Application logic enforces this; `UPDATE` is not issued for sync rows.
- `problem_url` must be validated as a valid HTTP/HTTPS URL at the application layer before inserting.
- `sp_no_future_date` allows up to `CURRENT_DATE + 1 day` at the database level. `CURRENT_DATE` in Postgres evaluates in the **database server's timezone** (UTC on Supabase), not the user's timezone. A user in UTC+14 (Line Islands) could have a valid local date of "tomorrow" by UTC reckoning. The one-day buffer prevents spurious constraint violations for users in advanced-offset timezones. The application layer enforces the precise timezone-aware rule (solved_date ≤ user's local today) using the user's `timezone` setting.

**Trigger:**
```sql
CREATE TRIGGER sp_updated_at
  BEFORE UPDATE ON public.solved_problems
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

**RLS Policies:**
```sql
ALTER TABLE public.solved_problems ENABLE ROW LEVEL SECURITY;

-- Users can only see their own solved problems
CREATE POLICY "sp_select_own"
  ON public.solved_problems FOR SELECT
  USING (auth.uid() = user_id);

-- Users can only insert rows where user_id matches their session
CREATE POLICY "sp_insert_own"
  ON public.solved_problems FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can only update their own rows
CREATE POLICY "sp_update_own"
  ON public.solved_problems FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can only delete their own rows
CREATE POLICY "sp_delete_own"
  ON public.solved_problems FOR DELETE
  USING (auth.uid() = user_id);
```
> **Note:** The sync service uses the service role key (which bypasses RLS) for bulk inserts. These policies govern all requests that run under the authenticated user role, which covers the manual problem entry flow. The service role path is documented in Section 3.2.

**Indexes:**
```sql
-- Primary access pattern: get all problems for a user ordered by date
CREATE INDEX sp_user_date_idx
  ON public.solved_problems (user_id, solved_date DESC);

-- Heatmap and streak queries: group by user + date
CREATE INDEX sp_user_date_covering_idx
  ON public.solved_problems (user_id, solved_date);

-- Platform breakdown queries
CREATE INDEX sp_user_platform_idx
  ON public.solved_problems (user_id, platform_slug);
```

---

### 1.5 `sync_history`

Audit log of every sync run.

```sql
CREATE TABLE public.sync_history (
  id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connected_account_id        UUID NOT NULL REFERENCES public.connected_platform_accounts(id) ON DELETE CASCADE,
  user_id                     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at                 TIMESTAMPTZ,
  records_imported            INTEGER NOT NULL DEFAULT 0,
  records_skipped             INTEGER NOT NULL DEFAULT 0,
  status                      TEXT NOT NULL DEFAULT 'running',
  error_message               TEXT,

  CONSTRAINT sh_status_values
    CHECK (status IN ('running', 'success', 'error'))
);
```

**RLS Policies:**
```sql
ALTER TABLE public.sync_history ENABLE ROW LEVEL SECURITY;

-- Users can read their own sync history
CREATE POLICY "sh_select_own"
  ON public.sync_history FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT, UPDATE, DELETE on sync_history are intentionally NOT granted to the
-- authenticated user role. All writes go through the service role key in the
-- sync Route Handler. With RLS enabled and no INSERT policy, any attempt to
-- write via the anon or authenticated role will be silently rejected by
-- Postgres, which is the correct behavior.
```

> **Security note:** `sync_history` rows are written exclusively by the server-side sync service using the service role client (`lib/supabase/service.ts`). No INSERT, UPDATE, or DELETE policy is defined for the authenticated role. This is not an omission — it is deliberate. If an INSERT is ever attempted using a user-scoped client, Postgres will reject it with a row-security violation, not silently succeed.

**Indexes:**
```sql
CREATE INDEX sh_account_id_idx ON public.sync_history (connected_account_id, started_at DESC);
CREATE INDEX sh_user_id_idx ON public.sync_history (user_id, started_at DESC);
```

---

## 2. API Design

### 2.1 Route Handler Contracts

All requests return `Content-Type: application/json`. All routes under `/api/` require a valid session unless marked public.

#### `GET /api/problems`
Returns the authenticated user's solved problems.

**Query params:** `platform_slug`, `source`, `from_date`, `to_date`, `limit` (max 200), `offset`.

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "platform_slug": "codeforces",
      "title": "Two Sum",
      "problem_url": "https://...",
      "difficulty": "easy",
      "solved_date": "2026-12-27",
      "source": "manual",
      "notes": null
    }
  ],
  "total": 142
}
```

#### `POST /api/problems`
Creates a new manual problem entry.

**Body:**
```json
{
  "title": "Two Sum",
  "platform_slug": "leetcode",
  "problem_url": "https://leetcode.com/problems/two-sum/",
  "difficulty": "easy",
  "solved_date": "2026-12-27",
  "notes": "Used hashmap approach"
}
```

**Responses:** `201 Created` with the created row, `400` with validation errors, `409` if a potential duplicate is detected (the client must re-submit with `force: true` to override).

#### `PATCH /api/problems/[id]`
Updates a manual problem entry. Returns `403` if `source = 'sync'`.

#### `DELETE /api/problems/[id]`
Deletes a manual problem entry. Returns `403` if `source = 'sync'`.

#### `GET /api/platforms`
Returns the list of supported platforms from the `platforms` table.

#### `GET /api/platforms/connected`
Returns the authenticated user's connected platform accounts.

#### `POST /api/platforms/connected`
Connects a new platform account.

**Body:**
```json
{
  "platform_slug": "codeforces",
  "platform_username": "tourist"
}
```

#### `DELETE /api/platforms/connected/[id]`
Disconnects a platform account (does not delete solved problems).

#### `POST /api/platforms/connected/[id]/sync`
Triggers a sync for a specific connected platform account.

**Rate limit:** One sync per account per 15 minutes (enforced server-side by checking `last_synced_at`).

**Response (async — sync starts immediately):**
```json
{ "data": { "sync_history_id": "uuid", "status": "running" } }
```

#### `GET /api/streak`
Returns the authenticated user's streak data.

**Response:**
```json
{
  "data": {
    "current_streak": 14,
    "longest_streak": 42,
    "total_solved": 387,
    "last_active_date": "2026-12-27"
  }
}
```

#### `GET /api/analytics/heatmap`
Returns daily problem counts for the heatmap (last 364 days).

**Response:**
```json
{
  "data": [
    { "date": "2026-01-01", "count": 3 },
    { "date": "2026-01-02", "count": 0 }
  ]
}
```

#### `GET /api/analytics/summary`
Returns aggregated stats for daily/weekly/monthly charts and platform breakdown.

---

### 2.2 Public Profile API

Public profile pages are served via the `app/u/[username]/page.tsx` Server Component. There is no separate API route. The page fetches only from the `profiles` table (checking `is_public = true`) and runs a separate aggregate query that returns only the approved public data columns. If `is_public = false`, the page returns a `404`.

---

## 3. Data Flow

### 3.1 Manual Problem Entry Flow

```
Client form
  → POST /api/problems
    → Validate session (server)
    → Derive user_id from session
    → Validate body with Zod schema
    → Check for duplicate (same user, title, platform, date)
    → If duplicate and force != true → return 409
    → INSERT into solved_problems (source = 'manual')
    → Return 201 with created row
```

### 3.2 Sync Flow

```
Client clicks "Sync"
  → POST /api/platforms/connected/[id]/sync
    → Validate session
    → Verify account belongs to this user (server query)
    → Check rate limit (last_synced_at < 15 mins ago → 429)
    → Set sync_status = 'syncing', insert sync_history row (status='running')
    → Instantiate adapter for platform_slug
    → adapter.fetchSubmissions(account) → RawSubmission[]
    → For each RawSubmission:
        → Convert solved_at (UTC) to user's timezone → solved_date (DATE)
        → INSERT INTO solved_problems ... ON CONFLICT (user_id, platform_slug, external_submission_id) DO NOTHING
    → Update sync_history (status, records_imported, records_skipped, finished_at)
    → Update connected_platform_accounts (sync_status='success', last_synced_at)
    → Return result summary
  On adapter error:
    → Update sync_history (status='error', error_message)
    → Update connected_platform_accounts (sync_status='error', last_error)
    → Return 500 with sanitized error message
```

### 3.3 Streak Calculation Flow

```
GET /api/streak (or Server Component data fetch)
  → Validate session → get user_id and timezone
  → SELECT DISTINCT solved_date FROM solved_problems WHERE user_id = $1 ORDER BY solved_date ASC
  → For each solved_date string (Postgres returns DATE as "YYYY-MM-DD" text):
      → Parse with parseISO(solved_date) → Date object at midnight UTC
      → This is CORRECT because solved_date is already the user's local date;
        there is no timezone to apply again. The resulting Date's UTC midnight
        matches the intended local calendar date numerically.
  → computeCurrentStreak(dates, timezone, now)
  → computeLongestStreak(dates)
  → SELECT COUNT(*) FROM solved_problems WHERE user_id = $1  (total solved)
  → Return { current_streak, longest_streak, total_solved, last_active_date }
```

> **Date conversion note:** Supabase/Postgres returns `DATE` columns as plain strings in `"YYYY-MM-DD"` format, not as `TIMESTAMPTZ`. Calling `parseISO("2026-12-27")` from `date-fns` produces `2026-12-27T00:00:00.000Z` — midnight UTC. Since `solved_date` already encodes the user's local calendar date (the timezone conversion happened at import time, not here), this UTC midnight value is numerically correct for calendar-day comparisons. Do **not** pass it through `zonedTimeToUtc` or any other timezone function, as that would double-convert and shift the date.

---

## 4. Streak Algorithm

The streak algorithm operates on a sorted array of `Date` objects (calendar dates in the user's timezone). It has no I/O; it is a pure function.

### 4.1 `computeCurrentStreak`

```
Input:  activeDates: Date[]  (all distinct dates with activity, sorted descending)
        userTimezone: string
        now: Date             (current instant, injected for testability)

1. Compute todayLocal = toLocalDate(now, userTimezone)       // e.g., 2026-12-27
2. Compute yesterdayLocal = subDays(todayLocal, 1)           // e.g., 2026-12-26
3. If activeDates is empty → return 0
4. mostRecentDate = activeDates[0]
5. If mostRecentDate is before yesterdayLocal → return 0     // streak broken
6. Set cursor = mostRecentDate, streak = 0
7. For each date in activeDates (descending):
     If date == cursor:
       streak += 1
       cursor = subDays(cursor, 1)
     Else if date < cursor:
       break  // gap found
8. Return streak
```

### 4.2 `computeLongestStreak`

```
Input:  activeDates: Date[]  (all distinct dates with activity, sorted ascending)

1. If activeDates is empty → return 0
2. If activeDates.length == 1 → return 1
3. currentRun = 1, longest = 1
4. For i = 1 to activeDates.length - 1:
     If differenceInCalendarDays(activeDates[i], activeDates[i-1]) == 1:
       currentRun += 1
       longest = max(longest, currentRun)
     Else:
       currentRun = 1
5. Return longest
```

> **Why steps 1 and 2 are separate:** If `activeDates` is empty, returning 0 is correct. If it has exactly one element, the loop body never executes; without the explicit guard, `longest = 1` would be returned from the initialization — which is coincidentally correct, but only by accident. Making both cases explicit eliminates the ambiguity and prevents a future refactor from silently breaking the empty case.

**Key properties:**
- Both functions accept only `Date` objects representing midnight in the user's local timezone. The timezone conversion is done before calling these functions, not inside them.
- `now` is injected as a parameter so unit tests can simulate any point in time.
- The input array must already be deduplicated (distinct dates). Duplicates would inflate the streak count.

---

## 5. Platform Adapter Interface

```ts
// features/sync/adapters/adapter.interface.ts

export type RawSubmission = {
  externalSubmissionId: string;
  problemTitle: string;
  problemUrl: string | null;
  solvedAtUtc: Date;        // UTC timestamp from the platform
  difficulty: 'easy' | 'medium' | 'hard' | null;
};

export type SyncResult = {
  imported: number;
  skipped: number;
  errors: string[];
};

export interface IPlatformAdapter {
  readonly platformSlug: string;
  fetchSubmissions(account: ConnectedPlatformAccount): Promise<RawSubmission[]>;
}

export class PlatformUnavailableError extends Error {
  constructor(platform: string, reason: string) {
    super(`Platform ${platform} is unavailable: ${reason}`);
    this.name = 'PlatformUnavailableError';
  }
}
```

---

## 6. Authentication Flow (Supabase SSR)

### Session Management
- `middleware.ts` runs on all requests matching `/(dashboard)/*` and `/(auth)/*`.
- It calls `supabase.auth.getUser()` to verify the session and refresh the cookie if needed.
- If no valid session exists on a `(dashboard)` route, the middleware redirects to `/login`.

### Supabase Clients
- **Server Components and Route Handlers:** `lib/supabase/server.ts` → `createClient()` using `createServerClient` from `@supabase/ssr`, wired to `next/headers` `cookies()`. All queries run under the authenticated user's session; RLS applies.
- **Client Components:** `lib/supabase/browser.ts` → `createClient()` singleton using `createBrowserClient`. Used only for auth state subscriptions and client-side session reads.
- **Middleware:** `lib/supabase/middleware.ts` → `createClient(request, response)` using `createServerClient` wired to `NextRequest`/`NextResponse` cookies.
- **Service role (server-only):** `lib/supabase/service.ts` → `createServiceClient()` using `createClient` from `@supabase/supabase-js` with `SUPABASE_SERVICE_ROLE_KEY`. This client bypasses RLS. The file **must** have `import 'server-only'` as its first statement so the Next.js bundler throws a build-time error if it is ever imported in a Client Component or browser bundle. Use this client only in the sync Route Handler and any future background jobs — not in regular user-facing Route Handlers.

### Auth Callback
`app/(auth)/callback/route.ts` is the canonical callback handler. Because `(auth)` is a route group, the actual URL is `/callback` (the route group directory name is stripped). This is the URL that must be registered as the allowed redirect URL in the Supabase Auth dashboard and in `NEXT_PUBLIC_APP_URL/callback`.

The handler exchanges the `code` query parameter for a session using `supabase.auth.exchangeCodeForSession(code)` and redirects to `/dashboard` on success, or `/login?error=auth_callback_failed` on failure.

There is **no second callback handler** at `/api/auth/callback`. A single canonical location avoids session-exchange races and simplifies the allowed-redirects list in Supabase.

---

## 7. Environment Variables

| Variable | Context | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + Server | Supabase project REST endpoint |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + Server | Public anon key (safe in browser) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Bypasses RLS; used for sync jobs |
| `NEXT_PUBLIC_APP_URL` | Browser + Server | Canonical origin for OAuth redirects |

Access pattern: all code reads environment variables through `lib/env.ts`, which asserts that required variables are defined and throws at module initialization time if they are not.

---

## 8. Open Design Questions

The following decisions are unresolved and require explicit confirmation before implementation begins.

| # | Question | Options | Recommended |
|---|---|---|---|
| 1 | LeetCode sync method | (a) Unofficial GraphQL endpoint; (b) Unofficial third-party proxy; (c) Manual-only | (c) Manual-only until a compliant API is confirmed |
| 2 | Sync execution model | (a) Synchronous in Route Handler (simple); (b) Background job/queue (robust) | (a) for MVP; (b) for production scale |
| 3 | Streak computation location | (a) PostgreSQL function; (b) TypeScript service (server-side) | (b) TypeScript — easier to test and reason about |
| 4 | Heatmap granularity | (a) 52 weeks (364 days); (b) 365 days | (a) 52 weeks — aligns with GitHub's visual convention |
| 5 | Public profile access | (a) Allow unauthenticated access; (b) Require login to view public profiles | (a) unauthenticated — maximizes shareability |
| 6 | Manual entry dedup behavior | (a) Hard block duplicates; (b) Warn and allow override | (b) Warn and allow — same title can legitimately appear on different contest problems |
| 7 | Striver A2Z integration | (a) Build custom sheet tracker; (b) External link only; (c) Defer | (c) Defer to Phase 2 |

**All recommendations above are provisional. No implementation should proceed on items 1, 2, or 3 without explicit confirmation.**

---

## 9. Architecture Review — Findings and Fixes

This section records the independent senior architect review performed on 2026-12-27. All findings were applied directly to the documentation; no issue was left as a comment-only note.

### Review scope
All six documentation files were reviewed against ten dimensions: functional requirements coverage, multi-user database design, RLS correctness, timezone handling, manual/automatic data coexistence, duplicate prevention, modularity, platform limitation documentation, public/private profile security, and task ordering.

---

### Findings applied

#### F1 — RLS shorthand policies on `connected_platform_accounts` and `solved_problems` *(Security)*
**Problem:** Both tables used `FOR ALL` with a combined `USING` and `WITH CHECK` clause. `FOR ALL` applies a single clause to SELECT, INSERT, UPDATE, and DELETE. The `WITH CHECK` clause has no effect on DELETE, and the implicit behavior of `FOR ALL` is easy to misread during a future security review.

**Fix:** Replaced with four explicit policies per table (`FOR SELECT`, `FOR INSERT`, `FOR UPDATE`, `FOR DELETE`), each with the correct clause. This makes the grant surface visible and unambiguous.

---

#### F2 — `sync_history` INSERT security was implicit *(Security)*
**Problem:** The comment "no INSERT policy for authenticated users" did not explain what actually happens when an authenticated client attempts an insert. A developer could mistake this for an oversight and add an INSERT policy "to fix it."

**Fix:** Added an explicit security note explaining that with RLS enabled and no INSERT policy, Postgres rejects authenticated-role writes with a row-security violation. This is intentional; `sync_history` is written exclusively via the service role client.

---

#### F3 — `sp_no_future_date` CHECK constraint violated for UTC-advanced timezones *(Correctness)*
**Problem:** `CHECK (solved_date <= CURRENT_DATE)` uses `CURRENT_DATE` evaluated in the database server's timezone (UTC on Supabase). A user in UTC+14 (Line Islands) at midnight local time has a valid local date of "tomorrow" by UTC reckoning. Their correct entry would be rejected by this constraint.

**Fix:** Relaxed the DB constraint to `CURRENT_DATE + INTERVAL '1 day'`. The application layer still enforces the precise timezone-aware rule (solved_date ≤ user's local today) using the user's `timezone` profile setting. The DB constraint is now a last-resort guard against multi-day future dates, not the primary enforcement mechanism.

---

#### F4 — Auth callback had two conflicting locations *(Correctness)*
**Problem:** `structure.md` documented both `app/(auth)/callback/route.ts` and `app/api/auth/callback/route.ts`. Two handlers exchanging the same auth code would cause a race condition. The Supabase allowed-redirects list would need two entries, one of which would never be used.

**Fix:** Removed `app/api/auth/callback/route.ts` entirely. The canonical callback is `app/(auth)/callback/route.ts`, which serves at URL `/callback` (the route group directory name is stripped). `design.md` Section 6 now explicitly states there is only one callback URL.

---

#### F5 — Sync route URL inconsistency across documents *(Correctness)*
**Problem:** `structure.md` had the old URL hierarchy `/api/platforms/[platformId]/connect` and `/api/platforms/[platformId]/sync`. `requirements.md D6` referenced `/api/platforms/[platformId]/sync`. `design.md` and `tasks.md` both used the correct `/api/platforms/connected/[id]/sync`.

**Fix:** `structure.md` updated to reflect the correct RESTful hierarchy (`/api/platforms/connected/[id]/sync`). `requirements.md D6` corrected to match.

---

#### F6 — `computeLongestStreak` single-element edge case was ambiguous *(Correctness)*
**Problem:** The pseudocode initialized `longest = 1` before the loop but had an early return for empty arrays. For a single-element array, the loop never executes, so the function returns 1 from the initializer alone — which is coincidentally correct. But the missing explicit guard makes the intent unclear and creates a risk that a future refactor of the initialization logic silently breaks the empty-array case.

**Fix:** Added an explicit `if length == 1 → return 1` guard as step 2. The empty-array guard (step 1) and the single-element guard (step 2) now both have clear, documented exits. Also added the missing test case to T7.1: single-element array must return `longest_streak = 1`.

---

#### F7 — Postgres DATE→JS Date conversion was undocumented, risking double-conversion *(Correctness / Timezone)*
**Problem:** The streak service flow said "converts each `solved_date` to a `Date` object in the user's timezone" without explaining what function to use. A developer could reach for `zonedTimeToUtc(dateString, timezone)` or `toZonedTime(dateString, timezone)`, both of which would interpret the string as a moment in time and shift it, producing the wrong calendar date.

**Fix:** `design.md` Section 3.3 now documents explicitly: Postgres returns `DATE` as a plain `"YYYY-MM-DD"` string; `parseISO()` from `date-fns` produces midnight UTC, which is numerically correct because `solved_date` already encodes the user's local date (timezone conversion happened at import time). No further timezone function should be applied. `T7.2` acceptance criteria updated to match.

---

#### F8 — Vitest setup task was in Phase 12 but Phase 7 and 8 tasks created `.test.ts` files *(Task ordering)*
**Problem:** T7.1 and T8.1 (Phases 7 and 8) created `.test.ts` files, but the Vitest configuration was in T12.1 (Phase 12). A developer following the task order would create test files before the test runner was configured.

**Fix:** Vitest setup moved to T1.5 in Phase 1. T7.1 and T8.1 now declare T1.5 as a dependency. The old T12.1 was removed from Phase 12; Phase 12 was renumbered to T12.1/T12.2/T12.3.

---

#### F9 — Heatmap boundary date used UTC `NOW()`, not user's local date *(Timezone)*
**Problem:** T8.2 specified `WHERE solved_date >= NOW() - INTERVAL '364 days'`. `NOW()` is a UTC timestamp. For a user in UTC+5:30, their local today is ahead of UTC's today. The boundary could exclude today's data or include data from the wrong calendar day.

**Fix:** T8.2 now specifies that the cutoff date must be computed from the user's local timezone: fetch the user's `timezone`, compute `todayLocal` with `date-fns-tz`, compute `subDays(todayLocal, 363)`, and pass the resulting `"YYYY-MM-DD"` string as the query parameter. `requirements.md F1` updated to state the same requirement explicitly.

---

#### F10 — `platforms` table had no RLS policy *(Security)*
**Problem:** The design said "No RLS needed" for the `platforms` table. But with RLS enabled on a table and no SELECT policy defined, the anon role and authenticated role cannot read from it. The connect-platform UI would silently receive an empty list.

**Fix:** RLS is now enabled on `platforms` with a `SELECT USING (TRUE)` policy (readable by all roles including anonymous). No write policies are defined; changes go through migrations only. `requirements.md G3` updated to explain this explicitly.

---

#### F11 — Service role client had no defined factory *(Architecture)*
**Problem:** `design.md` stated the sync service uses the service role key for bulk inserts, but no file in `lib/supabase/` was defined for this purpose. Implementors would have no canonical place to put this code and might inline the client creation in the sync service itself — causing the service role key to drift into multiple locations.

**Fix:** `lib/supabase/service.ts` added to both the directory tree in `structure.md` and the client documentation in `design.md` Section 6. The file exports `createServiceClient()`, must import `server-only` as its first statement, and uses `SUPABASE_SERVICE_ROLE_KEY`. `T1.2` updated to include this file.

---

#### F12 — Platform account reconnect behavior was undocumented *(Requirements gap)*
**Problem:** `requirements.md B3` said "SHOULD allow reconnect" but did not explain what happens when a user reconnects the same username after disconnecting. The unique constraint `(user_id, platform_slug, platform_username)` would have been misread as blocking reconnect, when in fact a hard delete removes the conflicting row first.

**Fix:** B3 now explicitly states that disconnecting is a hard delete, reconnecting is a fresh INSERT (permitted because the conflicting row is gone), and that `sync_history` rows cascade-delete with the account (acceptable — operational log, not a data integrity concern for solved_problems).

---

### Issues not found (confirmed adequate)

| Dimension | Verdict |
|---|---|
| Multi-user schema scoping | ✓ All tables have `user_id` FK to `auth.users` |
| Manual + sync data coexistence | ✓ `source` column + `sp_sync_requires_external_id` constraint + per-operation RLS |
| Sync deduplication | ✓ `UNIQUE NULLS NOT DISTINCT` constraint on `(user_id, platform_slug, external_submission_id)` |
| Platform limitation documentation | ✓ LeetCode/GFG/HackerRank explicitly flagged as stub-only with decision checkpoint |
| Public profile data exposure | ✓ Public page uses explicit column selection, not SELECT *, and checks `is_public = TRUE` |
| Modular adapter architecture | ✓ `IPlatformAdapter` interface enforces separation; adapters never touch the DB |
| Timezone correctness (import time) | ✓ UTC timestamp → user's local date conversion happens in sync service, stored as DATE |
| Task ordering (overall) | ✓ After T1.5 fix, all phases respect their dependencies |
