# Product Steering — DSA Streak Tracker

## Vision

DSA Streak Tracker is a unified coding practice dashboard that aggregates activity from multiple competitive programming and DSA platforms into a single streak, heatmap, and analytics view. It starts as a personal project and is architected from day one to serve multiple users at public scale.

The core insight: a developer who solves two problems on LeetCode and one on Codeforces on the same day has practiced DSA that day. No existing tool shows this as a single continuous streak.

---

## Target Users

**Primary (Phase 1)**
- Individual developers building a consistent DSA practice habit.
- Candidates preparing for technical interviews who use multiple platforms.
- Self-learners following structured sheets like Striver A2Z.

**Secondary (Phase 2+)**
- Teams and study groups who want to compare progress via leaderboards.
- Mentors tracking mentee consistency.
- Anyone who wants a shareable public coding profile.

---

## Problems Being Solved

1. **Fragmented activity.** A developer's practice is spread across LeetCode, Codeforces, GeeksforGeeks, and HackerRank. No single view exists.
2. **Lost streaks.** Solving on a different platform the same day does not preserve a streak on any individual platform.
3. **Invisible progress.** There is no contribution graph that spans all platforms.
4. **Manual tracking overhead.** Developers who use platforms without public APIs must manually log problems or abandon tracking entirely.
5. **Privacy mismatch.** Some users want a public profile; others want private tracking only.

---

## Core Features

### Authentication and Profiles
- Email/password registration and login via Supabase Auth.
- User profile with display name, bio, and timezone setting.
- Profile visibility toggle: private or public.

### Platform Connections
- Connect accounts from LeetCode, GeeksforGeeks, Codeforces, and HackerRank.
- Manage multiple connected accounts per platform.
- Track last-synced timestamp and sync health per connection.

### Manual Problem Tracking
- Log any solved problem: title, URL, platform, difficulty, solved date.
- Edit and delete manual entries.
- Duplicate guard: warn before saving a problem that shares the same title and platform on the same date.

### Automatic Synchronization
- Pull accepted submissions from connected platform accounts.
- Deduplication by external submission ID; re-syncing never creates duplicate records.
- Sync history log showing last run, record count, and errors.
- Runs on-demand or on a schedule (future).

### Unified Streak
- One active day = at least one accepted/verified submission or manual entry on that calendar date in the user's timezone.
- Current streak: consecutive days up to and including today or yesterday.
- Longest streak: all-time maximum consecutive-day run.
- Total problems solved across all sources.

### Analytics Dashboard
- GitHub-style contribution heatmap (52-week rolling window, color-coded by daily count).
- Daily, weekly, and monthly problem counts as bar/line charts.
- Platform-wise breakdown pie/bar chart.
- Difficulty distribution (where data is available).

### Privacy and Public Profiles
- Private profiles: all data visible only to the authenticated owner.
- Public profiles: display name, streak, heatmap, and platform stats visible to anyone via `/u/[username]`.
- Public profiles never expose email, auth details, or private notes.

---

## User Journeys

### New user onboarding
1. Register with email and password.
2. Set display name and timezone.
3. Connect at least one platform account or log a problem manually.
4. See streak, heatmap, and stats populate immediately.

### Daily usage
1. Solve problems on any platform.
2. Return to the dashboard; click "Sync" or wait for scheduled sync.
3. See today's activity reflected in the streak and heatmap.

### Manual entry
1. Navigate to "Add Problem."
2. Fill in title, platform, URL (optional), difficulty (optional), and date.
3. Submit; the entry appears in the activity log and updates the streak/heatmap.

### Sharing a profile
1. Set profile to public in settings.
2. Share the `/u/[username]` URL with others.
3. Viewers see the public profile without being able to log in or see private data.

### Reviewing progress
1. Open the analytics tab.
2. Switch between daily, weekly, and monthly views.
3. Filter by platform to understand where most activity happens.

---

## Privacy Requirements

- Row Level Security on all user-owned tables; a user can only read and write their own data.
- Public profile pages are served from a dedicated read-only query that selects only pre-approved columns.
- Authentication tokens are never stored client-side beyond what Supabase SSR cookies handle.
- The service role key is never exposed in browser bundles.
- Sync tokens and platform API credentials (if any) are stored server-side only.

---

## Future Expansion

- **Leaderboard:** Opt-in ranking of public users by streak, total problems, or platform-specific count.
- **Study groups:** Create a group, invite members, see aggregate or individual stats.
- **Striver sheet tracker:** Mark sheet problems as solved; track completion percentage.
- **Goal setting:** Set a daily/weekly problem target; track toward it with visual progress.
- **Badges and milestones:** Award badges for streak lengths, problem counts, and first syncs.
- **Email/push reminders:** Notify users when their streak is at risk (not solved anything yet today).
- **Additional platform adapters:** AtCoder, CodeChef, SPOJ, InterviewBit.
- **Team dashboards:** Organization-level aggregation for bootcamps or engineering teams.
- **Export:** Download personal activity data as CSV or JSON.
