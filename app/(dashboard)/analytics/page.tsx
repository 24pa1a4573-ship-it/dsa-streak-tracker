import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { ActivityChart } from '@/features/analytics/components/ActivityChart';
import { ContributionHeatmap } from '@/features/heatmap/components/ContributionHeatmap';
import {
  mockWeeklyChartData,
  mockMonthlyChartData,
  mockHeatmapData,
  mockPlatformStats,
  mockDashboardStats,
} from '@/lib/mock-data';

export const metadata: Metadata = { title: 'Analytics' };

export default function AnalyticsPage(): React.JSX.Element {
  const stats = mockDashboardStats;
  const totalSolvedAllPlatforms = mockPlatformStats.reduce((s, p) => s + p.totalSolved, 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Analytics"
        description="Deep-dive into your practice patterns and progress."
      />

      {/* Top KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'This Week',  value: mockWeeklyChartData.reduce((s, d) => s + d.count, 0), suffix: 'problems' },
          { label: 'This Month', value: mockMonthlyChartData.slice(-4).reduce((s, d) => s + d.count, 0), suffix: 'problems' },
          { label: 'Best Day',   value: Math.max(...mockHeatmapData.map((d) => d.count)), suffix: 'in one day' },
          { label: 'Active Days', value: stats.activeDays, suffix: 'total' },
        ].map(({ label, value, suffix }) => (
          <div key={label} className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl p-4">
            <div className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">{value}</div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5">{suffix}</div>
            <div className="text-[11px] text-[var(--text-muted)] mt-2 uppercase tracking-wider">{label}</div>
          </div>
        ))}
      </div>

      {/* Activity charts */}
      <section aria-label="Weekly and monthly charts">
        <h2 className="text-base font-semibold text-[var(--text-primary)] mb-3">Activity Over Time</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ActivityChart weeklyData={mockWeeklyChartData} monthlyData={mockMonthlyChartData} />

          {/* Platform breakdown card */}
          <Card>
            <CardHeader>
              <CardTitle>Platform Breakdown</CardTitle>
              <span className="text-xs text-[var(--text-muted)]">{totalSolvedAllPlatforms} total</span>
            </CardHeader>
            <div className="space-y-3">
              {mockPlatformStats.filter((p) => p.isConnected).map((p) => {
                const pct = Math.round((p.totalSolved / totalSolvedAllPlatforms) * 100);
                return (
                  <div key={p.platform}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-[var(--text-secondary)] font-medium capitalize">{p.platform}</span>
                      <span className="text-[var(--text-muted)] tabular-nums">{p.totalSolved} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-hover)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </section>

      {/* Difficulty distribution */}
      <section aria-label="Difficulty distribution">
        <h2 className="text-base font-semibold text-[var(--text-primary)] mb-3">Difficulty Distribution</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              label: 'Easy',
              value: mockPlatformStats.reduce((s, p) => s + p.easySolved,   0),
              color: 'text-brand-400',
              bar:   'bg-brand-500',
            },
            {
              label: 'Medium',
              value: mockPlatformStats.reduce((s, p) => s + p.mediumSolved, 0),
              color: 'text-warning',
              bar:   'bg-warning',
            },
            {
              label: 'Hard',
              value: mockPlatformStats.reduce((s, p) => s + p.hardSolved,   0),
              color: 'text-error',
              bar:   'bg-error',
            },
          ].map(({ label, value, color, bar }) => {
            const pct = Math.round((value / totalSolvedAllPlatforms) * 100);
            return (
              <Card key={label} className="text-center">
                <div className={['text-3xl font-bold tabular-nums', color].join(' ')}>{value}</div>
                <div className="text-sm text-[var(--text-secondary)] font-medium mt-1">{label}</div>
                <div className="mt-3 h-1.5 rounded-full bg-[var(--bg-hover)] overflow-hidden">
                  <div className={['h-full rounded-full', bar].join(' ')} style={{ width: `${pct}%` }} />
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-1">{pct}% of total</div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Heatmap */}
      <section aria-label="Contribution heatmap">
        <h2 className="text-base font-semibold text-[var(--text-primary)] mb-3">365-Day Activity</h2>
        <ContributionHeatmap data={mockHeatmapData} />
      </section>
    </div>
  );
}
