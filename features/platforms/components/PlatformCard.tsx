'use client';

import { useState, useEffect } from 'react';
import { formatDistanceToNow, format, parseISO } from 'date-fns';
import { RefreshCw, ExternalLink } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { PlatformStats } from '@/lib/types/common';
import { PlatformLabel } from '@/lib/types/common';

type PlatformCardProps = {
  stats: PlatformStats;
};

const platformColors: Record<string, { text: string; bg: string; border: string }> = {
  leetcode:      { text: 'text-[#FFA116]', bg: 'bg-[#FFA116]/10', border: 'border-[#FFA116]/20' },
  codeforces:    { text: 'text-[#318CE7]', bg: 'bg-[#318CE7]/10', border: 'border-[#318CE7]/20' },
  geeksforgeeks: { text: 'text-[#2F8D46]', bg: 'bg-[#2F8D46]/10', border: 'border-[#2F8D46]/20' },
  hackerrank:    { text: 'text-[#2EC866]', bg: 'bg-[#2EC866]/10', border: 'border-[#2EC866]/20' },
  manual:        { text: 'text-[var(--text-muted)]', bg: 'bg-[var(--bg-hover)]', border: 'border-[var(--border-default)]' },
};

const platformInitials: Record<string, string> = {
  leetcode:      'LC',
  codeforces:    'CF',
  geeksforgeeks: 'GFG',
  hackerrank:    'HR',
  manual:        'M',
};

function RelativeSyncTime({ isoString }: { isoString: string }): React.JSX.Element {
  // Start with a stable date string; hydrate to relative time on client.
  const [label, setLabel] = useState<string>(() => format(parseISO(isoString), 'MMM d'));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLabel(formatDistanceToNow(new Date(isoString), { addSuffix: true }));
  }, [isoString]);

  return <span>Synced {label}</span>;
}

export function PlatformCard({ stats }: PlatformCardProps): React.JSX.Element {
  const colors   = platformColors[stats.platform] ?? platformColors['manual'];
  const initials = platformInitials[stats.platform] ?? '?';
  const label    = PlatformLabel[stats.platform];

  const totalForBar = stats.totalSolved || 1;
  const easyPct   = Math.round((stats.easySolved   / totalForBar) * 100);
  const mediumPct = Math.round((stats.mediumSolved / totalForBar) * 100);
  const hardPct   = Math.round((stats.hardSolved   / totalForBar) * 100);

  return (
    <Card hoverable className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={['flex items-center justify-center size-10 rounded-xl font-bold text-sm border', colors.bg, colors.text, colors.border].join(' ')}>
            {initials}
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">{label}</div>
            {stats.isConnected && (
              <div className="text-xs text-[var(--text-muted)]">@{stats.username}</div>
            )}
          </div>
        </div>

        <Badge variant={stats.isConnected ? 'success' : 'default'} dot>
          {stats.isConnected ? 'Connected' : 'Disconnected'}
        </Badge>
      </div>

      {stats.isConnected ? (
        <>
          {/* Total count */}
          <div>
            <div className="text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {stats.totalSolved}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5">problems solved</div>
          </div>

          {/* Difficulty breakdown */}
          <div className="space-y-2">
            <div className="flex h-1.5 rounded-full overflow-hidden gap-0.5">
              <div className="bg-brand-500 rounded-l-full" style={{ width: `${easyPct}%` }} />
              <div className="bg-warning"                  style={{ width: `${mediumPct}%` }} />
              <div className="bg-error rounded-r-full"    style={{ width: `${hardPct}%` }} />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 text-brand-400">
                <span className="size-1.5 rounded-full bg-brand-500" /> Easy {stats.easySolved}
              </span>
              <span className="flex items-center gap-1 text-warning">
                <span className="size-1.5 rounded-full bg-warning" /> Med {stats.mediumSolved}
              </span>
              <span className="flex items-center gap-1 text-error">
                <span className="size-1.5 rounded-full bg-error" /> Hard {stats.hardSolved}
              </span>
            </div>
          </div>

          {/* Last synced */}
          {stats.lastSyncedAt && (
            <div className="text-[11px] text-[var(--text-muted)]">
              <RelativeSyncTime isoString={stats.lastSyncedAt} />
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1 border-t border-[var(--border-subtle)]">
            <Button variant="ghost" size="sm" leftIcon={<RefreshCw size={13} />} className="flex-1">
              Sync
            </Button>
            <Button variant="ghost" size="sm" leftIcon={<ExternalLink size={13} />}>
              Visit
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-4 gap-3 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            Connect your {label} account to track your submissions automatically.
          </p>
          <Button variant="primary" size="sm">Connect Account</Button>
        </div>
      )}
    </Card>
  );
}
