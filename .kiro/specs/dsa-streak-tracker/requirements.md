# Requirements — DSA Streak Tracker

## Document Purpose

This document is the authoritative functional specification for the DSA Streak Tracker application. It defines what the system must do, the rules it must enforce, and the constraints it must satisfy. It does not describe how to implement these requirements; that is covered in `design.md` and `tasks.md`.

---

## Requirement Categories

- **MUST** — non-negotiable; the feature is incomplete without it.
- **SHOULD** — strongly recommended; can be deferred to the next iteration.
- **MAY** — optional enhancement; implement only if time permits.

---

## A. Authentication

### A1. Registration
- **MUST** allow a user to register with an email address and a password.
- **MUST** validate the email format before submission.
- **MUST** enforce a minimum password length of 8 characters.
- **MUST** send a verification email via Supabase Auth before the account is active.
- **MUST NOT** create duplicate accounts for the same email address.
- **MUST** create a corresponding `profiles` row for the user immediately after registration (via a database trigger or Supabase Auth hook).

### A2. Login and Logout
- **MUST** authenticate users with email and password.
- **MUST** create a server-managed session cookie using `@supabase/ssr`.
- **MUST** redirect authenticated users away from `/login` and `/register`.
- **MUST** redirect unauthenticated users away from all `(dashboard)` routes to `/login`.
- **MUST** clear the session cookie on logout and redirect to the landing page.
- **SHOULD** support a "remember me" session that persists across browser restarts.

### A3. Protected Routes
- **MUST** protect all routes under `/(dashboard)/` via the Next.js middleware.
- **MUST** derive user identity exclusively from the server-side session. Never trust a user ID from the request body or query string.
- **MUST** return a `401` response from any API route called without a valid session.

### A4. User Profiles
- **MUST** store a `profiles` row for every authenticated user.
- **MUST** allow the user to set a unique `username` (URL-safe, 3–30 characters, alphanumeric and underscores only).
- **MUST** allow the user to set a `display_name` (1–60 characters).
- **SHOULD** allow the user to set a short `bio` (max 200 characters).
- **MUST** allow the user to set their `timezone` from an IANA timezone string (e.g., `Asia/Kolkata`). Default is `UTC`.
- **MUST** allow the user to toggle their profile between `private` and `public`.
- **MUST** default new profiles to `private`.

---

## B. Platform Management

### B1. Supported Platforms
The following platforms are defined in the system. Each has a fixed `slug`:

| Platform | Slug | Sync Method |
|---|---|---|
| LeetCode | `leetcode` | Unofficial (investigate; may be manual-only) |
| GeeksforGeeks | `geeksforgeeks` | Unofficial (investigate; may be manual-only) |
| Codeforces | `codeforces` | Official REST API |
| HackerRank | `hackerrank` | Unofficial (investigate; may be manual-only) |

### B2. Connecting an Account
- **MUST** allow a user to add a platform account by providing their username on that platform.
- **MUST** store the platform slug, the platform username, and the owning `user_id`.
- **MUST NOT** allow a user to connect the same platform username on the same platform more than once.
- **SHOULD** validate that the provided username exists on the platform (via a lightweight API call) before saving.
- **MUST** store a `sync_status` field: one of `idle`, `syncing`, `success`, `error`.
- **MUST** store a `last_synced_at` timestamp (nullable until first sync).
- **MUST** store a `last_error` text field for the most recent sync error message (nullable).

### B3. Managing Connections
- **MUST** allow a user to list their connected platform accounts.
- **MUST** allow a user to delete (disconnect) a platform account. Deleting a `connected_platform_accounts` row is a hard delete — the row is permanently removed.
- **MUST** preserve solved problems imported from a disconnected account; deleting the connection does not delete historical data. The `solved_problems` rows remain and continue to contribute to streak and heatmap calculations because they reference `user_id` directly, not the `connected_platform_accounts.id`.
- **SHOULD** allow a user to reconnect a previously disconnected platform. Reconnecting inserts a fresh `connected_platform_accounts` row for the same `(user_id, platform_slug, platform_username)` triple. This is permitted because the previous row was hard-deleted, so the unique constraint is no longer violated. The `sync_history` rows for the previous connection are retained (they reference the old `connected_account_id` which no longer exists, but the rows are preserved for the audit log via the `ON DELETE CASCADE` exemption — see below).

> **Schema note:** `sync_history.connected_account_id` references `connected_platform_accounts(id) ON DELETE CASCADE`. This means when a platform account is deleted, its sync history rows are also deleted. This is acceptable: sync history is an operational log, not a permanent audit trail. Historical solved problems are preserved regardless, since they reference `user_id` not `connected_account_id`.

### B4. Sync Status
- **MUST** display the sync status and last-synced timestamp for each connected account.
- **MUST** surface the last error message if the most recent sync failed.

---

## C. Manual Problem Tracking

### C1. Adding a Problem
- **MUST** allow a user to manually log a solved problem with the following fields:
  - `title` — required, 1–300 characters.
  - `platform_slug` — required, one of the defined platform slugs or a special `other` value.
  - `problem_url` — optional, must be a valid URL if provided.
  - `difficulty` — optional, one of `easy`, `medium`, `hard`.
  - `solved_date` — required, a calendar date (not a datetime). Must not be in the future relative to the user's local timezone. The database constraint permits up to one day ahead of UTC to accommodate the UTC+14 edge case; the application validates strictly against the user's configured timezone.
  - `notes` — optional, max 1000 characters.
- **MUST** stamp the entry as `source = 'manual'`.
- **MUST** associate the entry with the authenticated user's `user_id` (server-derived).

### C2. Editing a Problem
- **MUST** allow a user to edit all fields of a manually entered problem.
- **MUST NOT** allow editing problems imported via sync (source = `sync`); those are read-only.
- **MUST** validate the same field rules on edit as on create.

### C3. Deleting a Problem
- **MUST** allow a user to delete a manually entered problem.
- **MUST NOT** allow deleting sync-imported problems.
- **SHOULD** show a confirmation prompt before deletion.

### C4. Duplicate Warning
- **MUST** check whether a problem with the same `title` and `platform_slug` already exists for the user on the same `solved_date`.
- **MUST** warn the user before creating a duplicate; the user must explicitly confirm to proceed.
- This is a warning, not a hard block, because two problems can legitimately share the same title on different contests.

---

## D. Automatic Synchronization

### D1. Adapter Contract
- **MUST** implement each platform integration as a class or object that satisfies `IPlatformAdapter`.
- An adapter **MUST** accept a `ConnectedPlatformAccount` and return a list of `RawSubmission` objects.
- A `RawSubmission` **MUST** include:
  - `external_submission_id` — the platform's unique ID for this submission.
  - `problem_title` — the problem name.
  - `problem_url` — URL to the problem (if available).
  - `status` — the submission verdict; adapters must only return `accepted` verdicts.
  - `solved_at` — the UTC timestamp of the submission.
  - `difficulty` — optional.
- An adapter **MUST NOT** write to the database. It only fetches and transforms data.
- An adapter **MUST** throw a typed `PlatformUnavailableError` (not return an empty array) if the platform API is unreachable or returns an unexpected error.

### D2. Codeforces
- **MUST** use the official Codeforces REST API (`codeforces.com/api/`).
- **MUST** call `user.status` with the `handle` parameter to fetch submissions.
- **MUST** filter to only `verdict: "OK"` submissions.
- **MUST** deduplicate by `contestId + submissionId` as the `external_submission_id`.
- **MUST** respect Codeforces rate limits (5 requests per second per IP). Use exponential backoff on `429` responses.
- **SHOULD** paginate through all results using the `from` and `count` parameters on the first sync; use `from=1&count=100` on subsequent syncs to check for new submissions.

### D3. LeetCode
- The LeetCode public API has no official documentation and no guaranteed stability. The official GraphQL endpoint requires authentication and may block server-to-server requests.
- **MUST NOT** claim or implement LeetCode sync functionality until a reliable, stable, and terms-compliant integration method is confirmed.
- **MUST** implement the LeetCode adapter as a stub that throws `PlatformUnavailableError` with a clear message until a viable method is verified.
- **SHOULD** investigate the LeetCode public GraphQL endpoint (`leetcode.com/graphql`) under the user's own authenticated session as a potential future path.
- **Decision checkpoint:** Before implementing LeetCode sync, document the chosen method and its terms-of-service status for review.

### D4. GeeksforGeeks and HackerRank
- Neither platform has a public, documented API for fetching user submissions.
- **MUST NOT** implement sync for GeeksforGeeks or HackerRank until a reliable method is confirmed.
- **MUST** implement both adapters as stubs that throw `PlatformUnavailableError`.
- Manual entry is the supported path for these platforms until a sync method is established.

### D5. Deduplication
- **MUST** use `(user_id, platform_slug, external_submission_id)` as the unique key for sync-imported problems.
- **MUST** use `INSERT ... ON CONFLICT DO NOTHING` (or equivalent) so that re-running a sync never creates duplicate rows.
- **MUST NOT** update existing rows on conflict (a submission's data is immutable once imported).

### D6. Sync Execution
- **MUST** update `connected_platform_accounts.sync_status = 'syncing'` before starting a sync.
- **MUST** update `sync_status = 'success'` and `last_synced_at = NOW()` on completion.
- **MUST** update `sync_status = 'error'` and `last_error = <message>` on failure.
- **MUST** write a row to `sync_history` recording: account ID, started at, finished at, records imported, records skipped, error message.
- **MUST** run sync in a Route Handler (`POST /api/platforms/connected/[id]/sync`), never in a Server Action or Client Component.
- **SHOULD** implement a per-user rate limit: no more than one sync per platform account per 15 minutes.

### D7. Error Handling
- **MUST** catch all adapter errors and convert them to a structured `SyncResult` without crashing the Route Handler.
- **MUST NOT** expose raw error messages from third-party APIs to the client; log them server-side and return a sanitized message.

---

## E. Unified Streak

### E1. Active Day Definition
- One active day = at least one record in `solved_problems` for the user where the `solved_date` falls on a given calendar date in the user's configured timezone.
- Multiple records on the same calendar date count as one active day regardless of platform, source, or time of day.

### E2. Current Streak
- Definition: the number of consecutive calendar days ending on today or yesterday (in the user's timezone) on which the user has at least one active day.
- **If today has activity:** streak extends through today.
- **If today has no activity but yesterday does:** streak is still alive (the user has until end of today to extend it). The streak count reflects the run ending on yesterday.
- **If neither today nor yesterday has activity:** the current streak is 0.
- The streak is calculated fresh on each request; it is not stored in the database.

### E3. Longest Streak
- Definition: the longest run of consecutive calendar dates with at least one solved problem, calculated over all historical data.
- Calculated independently from the current streak.
- Calculated fresh on each request.

### E4. Total Problems Solved
- Count of distinct `solved_problems` rows for the user, regardless of platform or source.
- A sync-imported submission and a manual entry that happen to describe the same problem on the same day are two separate rows (manual entry is not auto-deduplicated against sync data, since the user chose to log it manually). The duplicate warning in C4 mitigates accidental doubles.

### E5. Timezone Handling
- All streak and heatmap calculations use the user's `timezone` from their `profiles` row.
- The user's local calendar date is derived from each problem's `solved_date` column (a `DATE` type stored in the user's local date, not a `TIMESTAMPTZ`).
- For sync-imported submissions, the UTC `solved_at` timestamp must be converted to the user's timezone to determine the local `solved_date` at import time.
- Timezone conversion must use `date-fns-tz`. Do not use `new Date().toLocaleDateString()` or similar locale-dependent methods.

### E6. Backdated Manual Entries
- **MUST** accept `solved_date` values in the past (no earlier than 2010-01-01).
- **MUST NOT** accept `solved_date` values in the future.
- Backdated entries participate fully in streak and heatmap calculations.
- Backdating can extend or restore a historical streak. This is by design — the user is recording problems they genuinely solved.

### E7. Edge Cases (must have unit tests)
- Empty activity history → current streak = 0, longest streak = 0.
- Single day of activity today → current streak = 1, longest streak = 1.
- Single day of activity yesterday, nothing today → current streak = 1 (streak alive).
- Gap of one day → streak broken; current streak starts from the more recent run.
- Activity only from one platform; activity only from multiple platforms on the same day.
- DST transition: a day appears to have 23 or 25 hours. The calendar date in the user's timezone must remain correct.
- Same problem submitted twice on the same day (two rows) — counts as one active day, not two.
- Activity on Dec 31 and Jan 1 of consecutive years — streak crosses year boundary correctly.

---

## F. Analytics

### F1. Contribution Heatmap
- **MUST** display a 52-week rolling heatmap: the 364 calendar days ending on today in the user's configured timezone (not UTC's today).
- Each cell represents one calendar day. Color intensity reflects the number of problems solved that day (0 = no activity, 1 = light, 5+ = darkest).
- **MUST** show the exact problem count on hover/tooltip.
- Heatmap data must be aggregated server-side before sending to the client.
- The date range boundary (`cutoff = today - 363 days`) must be computed using the user's timezone, not the server's UTC clock. Use `date-fns-tz` to derive the user's local today, then subtract days.

### F2. Daily Statistics
- **MUST** show a bar chart of problems solved per day for the last 30 days.

### F3. Weekly Statistics
- **MUST** show a bar chart of problems solved per week for the last 12 weeks.

### F4. Monthly Statistics
- **MUST** show a bar chart of problems solved per month for the last 12 months.

### F5. Platform Breakdown
- **MUST** show a chart or table of total problems solved per platform.
- **SHOULD** show platform breakdown as a percentage of total.

### F6. Difficulty Distribution
- **SHOULD** show a chart of easy / medium / hard breakdown where difficulty data is available.
- Entries where difficulty is `null` are grouped as "unknown."

---

## G. Privacy and Public Profiles

### G1. Profile Visibility
- **MUST** support two visibility states: `private` (default) and `public`.
- A `private` profile: all data is only accessible to the authenticated owner.
- A `public` profile: a subset of data is accessible to any visitor (including unauthenticated users) at `/u/[username]`.

### G2. Public Profile Content
The `/u/[username]` page **MUST** display only:
- Display name.
- Current streak.
- Longest streak.
- Total problems solved.
- Contribution heatmap (52-week).
- Platform-wise total counts.

The public profile page **MUST NOT** expose:
- Email address.
- Password or auth tokens.
- Private notes on problems.
- Sync credentials or platform API tokens.
- Problem titles or URLs if the user has not opted to show them (default: show counts only).

### G3. Row Level Security
- **MUST** enable RLS on all tables, including `platforms`.
- RLS policies **MUST** ensure that a user can only `SELECT`, `INSERT`, `UPDATE`, and `DELETE` their own rows on user-owned tables.
- The `platforms` table has RLS enabled but a permissive `SELECT USING (TRUE)` policy so that all roles (including anonymous) can read the platform reference list. No write grants are defined on `platforms`; changes go through migrations only.
- Public profile data **MUST** be served via a dedicated read path that explicitly selects only approved columns, not by relaxing RLS on the main tables.
- The service role key bypasses RLS; it must only be used server-side in contexts that explicitly require elevated access (e.g., background sync jobs).

### G4. Username Uniqueness
- **MUST** enforce username uniqueness at the database level with a `UNIQUE` constraint on `profiles.username`.
- **MUST** validate username format before saving: 3–30 characters, characters `[a-zA-Z0-9_]` only, first character must be a letter or underscore (not a digit). Regex: `^[a-zA-Z_][a-zA-Z0-9_]{2,29}$`.

---

## H. Non-Functional Requirements

### H1. Multi-User Readiness
- The database schema and all queries **MUST** be scoped by `user_id` from day one.
- No global tables or shared mutable state between users.

### H2. Performance
- Dashboard page initial load **SHOULD** complete in under 2 seconds on a standard broadband connection.
- Streak and heatmap calculations for one year of data **MUST** complete in under 500ms server-side.
- Supabase queries must use appropriate indexes (see `design.md`).

### H3. Data Integrity
- **MUST** use database-level constraints (NOT NULL, CHECK, UNIQUE, FK) as the last line of defense.
- Application-level validation is in addition to, not instead of, database constraints.

### H4. Scalability
- The schema supports an unlimited number of users, platform connections, and solved problems per user without structural changes.

### H5. Accessibility
- **SHOULD** meet WCAG 2.1 AA for all pages.
- Color-coded heatmap cells **MUST** include a non-color visual or tooltip for colorblind users.
