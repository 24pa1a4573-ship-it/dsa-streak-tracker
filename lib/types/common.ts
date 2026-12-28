/**
 * Shared cross-feature types for DSA Streak Tracker.
 * These types describe the domain model consumed by UI components.
 * Real data will come from Supabase; for now components use mock data
 * shaped to these exact types.
 */

// ─── Platform ───────────────────────────────────────────────────────────────

export const Platform = {
  LEETCODE:     'leetcode',
  CODEFORCES:   'codeforces',
  GEEKSFORGEEKS: 'geeksforgeeks',
  HACKERRANK:   'hackerrank',
  MANUAL:       'manual',
} as const;
export type Platform = typeof Platform[keyof typeof Platform];

export const PlatformLabel: Record<Platform, string> = {
  leetcode:     'LeetCode',
  codeforces:   'Codeforces',
  geeksforgeeks: 'GeeksforGeeks',
  hackerrank:   'HackerRank',
  manual:       'Manual',
};

// ─── Difficulty ──────────────────────────────────────────────────────────────

export const Difficulty = {
  EASY:   'easy',
  MEDIUM: 'medium',
  HARD:   'hard',
} as const;
export type Difficulty = typeof Difficulty[keyof typeof Difficulty];

// ─── Problem ─────────────────────────────────────────────────────────────────

export type Problem = {
  id: string;
  title: string;
  url: string | undefined;
  platform: Platform;
  difficulty: Difficulty | undefined;
  /** ISO 8601 date string — the calendar date the problem was solved */
  solvedAt: string;
  /** true = pulled from platform API; false = manually entered */
  isAutoSynced: boolean;
  tags: string[];
};

// ─── Daily Activity ──────────────────────────────────────────────────────────

export type DailyActivity = {
  /** ISO 8601 date string — YYYY-MM-DD */
  date: string;
  count: number;
};

// ─── Platform Stats ──────────────────────────────────────────────────────────

export type PlatformStats = {
  platform: Platform;
  username: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  /** Most recent sync ISO timestamp, or undefined if never synced */
  lastSyncedAt: string | undefined;
  isConnected: boolean;
};

// ─── Dashboard Statistics ─────────────────────────────────────────────────────

export type DashboardStatistics = {
  currentStreak: number;
  longestStreak: number;
  totalSolved: number;
  activeDays: number;
  /** Percentage change vs previous period (optional for now) */
  streakChangePercent: number | undefined;
  totalSolvedChangePercent: number | undefined;
};

// ─── User Profile ─────────────────────────────────────────────────────────────

export type UserProfile = {
  id: string;
  username: string;
  displayName: string;
  bio: string | undefined;
  avatarUrl: string | undefined;
  /** IANA timezone string, e.g. "America/New_York" */
  timezone: string;
  isPublic: boolean;
  createdAt: string;
};

// ─── Chart Data ──────────────────────────────────────────────────────────────

export type WeeklyChartPoint = {
  /** Short day label: "Mon", "Tue", etc. */
  day: string;
  count: number;
};

export type MonthlyChartPoint = {
  /** Short month-day label: "Dec 1", "Dec 8", etc. */
  week: string;
  count: number;
};

// ─── Result type (for future service functions) ───────────────────────────────

export type Result<T> =
  | { data: T; error: null }
  | { data: null; error: string };
