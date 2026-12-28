import type { Metadata } from 'next';
import { ExternalLink, Flame, Trophy, Code2, CalendarDays } from 'lucide-react';
import { mockUserProfile, mockDashboardStats, mockPlatformStats } from '@/lib/mock-data';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { PlatformLabel } from '@/lib/types/common';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage(): React.JSX.Element {
  const user  = mockUserProfile;
  const stats = mockDashboardStats;

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Your public coding profile and achievements." />

      {/* Profile card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 flex flex-col items-center text-center gap-4">
          {/* Avatar */}
          <div className="size-20 rounded-full bg-brand-500/20 border-2 border-brand-500/30 flex items-center justify-center">
            <span className="text-3xl font-bold text-brand-400">
              {user.displayName.charAt(0).toUpperCase()}
            </span>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">{user.displayName}</h2>
            <p className="text-sm text-[var(--text-muted)]">@{user.username}</p>
          </div>

          {user.bio && (
            <p className="text-sm text-[var(--text-secondary)] max-w-xs">{user.bio}</p>
          )}

          <div className="flex items-center gap-2">
            <Badge variant={user.isPublic ? 'success' : 'default'} dot>
              {user.isPublic ? 'Public profile' : 'Private'}
            </Badge>
          </div>

          {user.isPublic && (
            <a
              href={`/u/${user.username}`}
              className="inline-flex items-center gap-1.5 text-xs text-brand-400 hover:text-brand-300 transition-colors"
            >
              View public profile <ExternalLink size={11} />
            </a>
          )}

          <div className="w-full pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
            <span>Timezone: {user.timezone}</span>
          </div>
        </Card>

        {/* Stats overview */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { icon: <Flame size={16} />,       label: 'Current Streak', value: `${stats.currentStreak}d`, color: 'text-brand-400' },
              { icon: <Trophy size={16} />,      label: 'Longest Streak', value: `${stats.longestStreak}d`, color: 'text-warning'   },
              { icon: <Code2 size={16} />,       label: 'Total Solved',   value: stats.totalSolved,          color: 'text-info'      },
              { icon: <CalendarDays size={16} />, label: 'Active Days',   value: stats.activeDays,            color: 'text-brand-300' },
            ].map(({ icon, label, value, color }) => (
              <div key={label} className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl p-4">
                <div className={['mb-1', color].join(' ')}>{icon}</div>
                <div className={['text-xl font-bold tabular-nums', color].join(' ')}>{value}</div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{label}</div>
              </div>
            ))}
          </div>

          {/* Connected platforms summary */}
          <Card>
            <h3 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-3">
              Platform Accounts
            </h3>
            <div className="space-y-2">
              {mockPlatformStats.map((p) => (
                <div key={p.platform} className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)] last:border-0">
                  <div className="flex items-center gap-2">
                    <span className={p.isConnected ? 'text-brand-400' : 'text-[var(--text-muted)]'}>
                      <span className={['size-2 rounded-full inline-block', p.isConnected ? 'bg-brand-500' : 'bg-[var(--text-muted)]'].join(' ')} />
                    </span>
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {PlatformLabel[p.platform]}
                    </span>
                    {p.isConnected && (
                      <span className="text-xs text-[var(--text-muted)]">@{p.username}</span>
                    )}
                  </div>
                  <span className="text-sm text-[var(--text-secondary)] tabular-nums">
                    {p.isConnected ? `${p.totalSolved} solved` : 'Not connected'}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
