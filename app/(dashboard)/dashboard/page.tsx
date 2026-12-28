import type { Metadata } from 'next';
import { Flame, Trophy, Code2, CalendarDays } from 'lucide-react';
import {
  mockDashboardStats,
  mockUserProfile,
  mockPlatformStats,
  mockRecentProblems,
  mockHeatmapData,
  mockWeeklyChartData,
  mockMonthlyChartData,
} from '@/lib/mock-data';
import { WelcomeSection } from '@/features/streak/components/WelcomeSection';
import { StatCard } from '@/features/streak/components/StatCard';
import { ContributionHeatmap } from '@/features/heatmap/components/ContributionHeatmap';
import { PlatformCard } from '@/features/platforms/components/PlatformCard';
import { RecentActivity } from '@/features/problems/components/RecentActivity';
import { ActivityChart } from '@/features/analytics/components/ActivityChart';

export const metadata: Metadata = {
  title: 'Dashboard',
};

export default function DashboardPage(): React.JSX.Element {
  const stats = mockDashboardStats;

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <WelcomeSection user={mockUserProfile} stats={stats} />

      {/* Stat cards */}
      <section aria-label="Key statistics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Current Streak"
            value={stats.currentStreak}
            unit="days"
            icon={<Flame size={20} />}
            iconColor="text-brand-400"
            iconBg="bg-brand-500/10"
            changePercent={stats.streakChangePercent}
          />
          <StatCard
            title="Longest Streak"
            value={stats.longestStreak}
            unit="days"
            icon={<Trophy size={20} />}
            iconColor="text-warning"
            iconBg="bg-warning/10"
          />
          <StatCard
            title="Total Solved"
            value={stats.totalSolved}
            icon={<Code2 size={20} />}
            iconColor="text-info"
            iconBg="bg-info/10"
            changePercent={stats.totalSolvedChangePercent}
          />
          <StatCard
            title="Active Days"
            value={stats.activeDays}
            icon={<CalendarDays size={20} />}
            iconColor="text-brand-300"
            iconBg="bg-brand-500/10"
          />
        </div>
      </section>

      {/* Heatmap */}
      <section aria-label="Contribution heatmap">
        <ContributionHeatmap data={mockHeatmapData} />
      </section>

      {/* Chart + Recent Activity side by side */}
      <section aria-label="Activity and recent problems">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ActivityChart
            weeklyData={mockWeeklyChartData}
            monthlyData={mockMonthlyChartData}
          />
          <RecentActivity problems={mockRecentProblems} limit={6} />
        </div>
      </section>

      {/* Platform stats */}
      <section aria-label="Platform statistics">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Connected Platforms</h2>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Your problem-solving stats across all platforms.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {mockPlatformStats.map((platform) => (
            <PlatformCard key={platform.platform} stats={platform} />
          ))}
        </div>
      </section>
    </div>
  );
}
