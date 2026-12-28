/**
 * MOCK DATA — for UI development only.
 *
 * This data is fabricated for demonstration purposes.
 * It is NOT platform-verified submission data.
 * Replace these imports with real Supabase queries when the backend is ready.
 */

import { subDays, format } from 'date-fns';
import type {
  Problem,
  DailyActivity,
  PlatformStats,
  DashboardStatistics,
  UserProfile,
  WeeklyChartPoint,
  MonthlyChartPoint,
} from '@/lib/types/common';

// Use a stable reference date so this module can be evaluated at build time
// without triggering Next.js "unstable new Date()" prerender warnings.
// In production, all dates come from the database.
const REF_DATE = new Date('2026-12-28T12:00:00.000Z');

function daysAgo(n: number): string {
  return format(subDays(REF_DATE, n), 'yyyy-MM-dd');
}

function isoAgo(ms: number): string {
  return new Date(REF_DATE.getTime() - ms).toISOString();
}

// ─── User Profile ─────────────────────────────────────────────────────────────

export const mockUserProfile: UserProfile = {
  id:          'mock-user-001',
  username:    'karthik',
  displayName: 'Karthik',
  bio:         'Building consistency in DSA, one problem at a time.',
  avatarUrl:   undefined,
  timezone:    'Asia/Kolkata',
  isPublic:    true,
  createdAt:   '2024-01-15T00:00:00.000Z',
};

// ─── Dashboard Statistics ─────────────────────────────────────────────────────

export const mockDashboardStats: DashboardStatistics = {
  currentStreak:              23,
  longestStreak:              47,
  totalSolved:               312,
  activeDays:                198,
  streakChangePercent:        15,
  totalSolvedChangePercent:   8,
};

// ─── Platform Statistics ──────────────────────────────────────────────────────

export const mockPlatformStats: PlatformStats[] = [
  {
    platform:     'leetcode',
    username:     'karthik_dev',
    totalSolved:  185,
    easySolved:    72,
    mediumSolved:  93,
    hardSolved:    20,
    lastSyncedAt: isoAgo(1000 * 60 * 30),          // 30 min ago
    isConnected:  true,
  },
  {
    platform:     'codeforces',
    username:     'karthik_cf',
    totalSolved:   68,
    easySolved:    30,
    mediumSolved:  28,
    hardSolved:    10,
    lastSyncedAt: isoAgo(1000 * 60 * 60 * 2),       // 2h ago
    isConnected:  true,
  },
  {
    platform:     'geeksforgeeks',
    username:     'karthik_gfg',
    totalSolved:   42,
    easySolved:    18,
    mediumSolved:  19,
    hardSolved:     5,
    lastSyncedAt: isoAgo(1000 * 60 * 60 * 5),       // 5h ago
    isConnected:  true,
  },
  {
    platform:     'hackerrank',
    username:     'karthik_hr',
    totalSolved:   17,
    easySolved:     9,
    mediumSolved:   6,
    hardSolved:     2,
    lastSyncedAt: undefined,
    isConnected:  false,
  },
];

// ─── Recent Problems ──────────────────────────────────────────────────────────

export const mockRecentProblems: Problem[] = [
  {
    id:           'p-001',
    title:        'Two Sum',
    url:          'https://leetcode.com/problems/two-sum/',
    platform:     'leetcode',
    difficulty:   'easy',
    solvedAt:     daysAgo(0),
    isAutoSynced: true,
    tags:         ['Array', 'Hash Table'],
  },
  {
    id:           'p-002',
    title:        'Longest Substring Without Repeating Characters',
    url:          'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
    platform:     'leetcode',
    difficulty:   'medium',
    solvedAt:     daysAgo(1),
    isAutoSynced: true,
    tags:         ['String', 'Sliding Window'],
  },
  {
    id:           'p-003',
    title:        'Theatre Square',
    url:          'https://codeforces.com/problemset/problem/1/A',
    platform:     'codeforces',
    difficulty:   'easy',
    solvedAt:     daysAgo(1),
    isAutoSynced: true,
    tags:         ['Math'],
  },
  {
    id:           'p-004',
    title:        'Binary Tree Level Order Traversal',
    url:          'https://leetcode.com/problems/binary-tree-level-order-traversal/',
    platform:     'leetcode',
    difficulty:   'medium',
    solvedAt:     daysAgo(2),
    isAutoSynced: true,
    tags:         ['Tree', 'BFS'],
  },
  {
    id:           'p-005',
    title:        'Reverse a Linked List',
    url:          'https://www.geeksforgeeks.org/reverse-a-linked-list/',
    platform:     'geeksforgeeks',
    difficulty:   'easy',
    solvedAt:     daysAgo(2),
    isAutoSynced: false,
    tags:         ['Linked List'],
  },
  {
    id:           'p-006',
    title:        'Word Break',
    url:          'https://leetcode.com/problems/word-break/',
    platform:     'leetcode',
    difficulty:   'medium',
    solvedAt:     daysAgo(3),
    isAutoSynced: true,
    tags:         ['DP', 'String'],
  },
  {
    id:           'p-007',
    title:        'Sort an Array',
    url:          undefined,
    platform:     'manual',
    difficulty:   'medium',
    solvedAt:     daysAgo(3),
    isAutoSynced: false,
    tags:         ['Sorting'],
  },
  {
    id:           'p-008',
    title:        'Maximum Subarray',
    url:          'https://leetcode.com/problems/maximum-subarray/',
    platform:     'leetcode',
    difficulty:   'medium',
    solvedAt:     daysAgo(4),
    isAutoSynced: true,
    tags:         ['Array', 'DP'],
  },
];

// ─── Heatmap Activity (365 days) ──────────────────────────────────────────────

function buildHeatmapData(): DailyActivity[] {
  const days: DailyActivity[] = [];
  // Use deterministic values based on index to avoid random() at module load
  for (let i = 364; i >= 0; i--) {
    const date = subDays(REF_DATE, i);
    // Deterministic activity pattern: use a hash of the day index
    const seed       = ((i * 2654435761) >>> 0) % 100;
    const threshold  = i < 30 ? 85 : i < 90 ? 70 : 55;
    const isActive   = seed < threshold;
    const count      = isActive ? (seed % 7) + 1 : 0;

    days.push({ date: format(date, 'yyyy-MM-dd'), count });
  }
  return days;
}

export const mockHeatmapData: DailyActivity[] = buildHeatmapData();

// ─── Weekly Chart ─────────────────────────────────────────────────────────────

export const mockWeeklyChartData: WeeklyChartPoint[] = [
  { day: 'Mon', count: 3 },
  { day: 'Tue', count: 5 },
  { day: 'Wed', count: 2 },
  { day: 'Thu', count: 7 },
  { day: 'Fri', count: 4 },
  { day: 'Sat', count: 6 },
  { day: 'Sun', count: 1 },
];

// ─── Monthly Chart (last 12 weeks) ───────────────────────────────────────────

export const mockMonthlyChartData: MonthlyChartPoint[] = Array.from({ length: 12 }, (_, i) => {
  const weekStart = subDays(REF_DATE, (11 - i) * 7);
  // Deterministic count using week index
  const seed = ((i * 1234567891) >>> 0) % 25;
  return {
    week:  format(weekStart, 'MMM d'),
    count: seed + 5,
  };
});
