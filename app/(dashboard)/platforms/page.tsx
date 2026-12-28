import type { Metadata } from 'next';
import { RefreshCw } from 'lucide-react';
import { mockPlatformStats } from '@/lib/mock-data';
import { PageHeader } from '@/components/layout/PageHeader';
import { PlatformCard } from '@/features/platforms/components/PlatformCard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'Platforms' };

export default function PlatformsPage(): React.JSX.Element {
  const connected   = mockPlatformStats.filter((p) => p.isConnected);
  const disconnected = mockPlatformStats.filter((p) => !p.isConnected);

  return (
    <div>
      <PageHeader
        title="Platforms"
        description="Connect your coding platform accounts to automatically sync submissions."
        actions={
          <Button variant="secondary" size="md" leftIcon={<RefreshCw size={15} />}>
            Sync All
          </Button>
        }
      />

      {/* Sync info banner */}
      <Card className="mb-6 bg-brand-500/5 border-brand-500/15">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {connected.length} of {mockPlatformStats.length} platforms connected
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Submissions sync automatically every few hours. Use &ldquo;Sync All&rdquo; to pull the latest data now.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] shrink-0">
            <span className="size-2 rounded-full bg-brand-500 animate-pulse" />
            Auto-sync active
          </div>
        </div>
      </Card>

      {/* Connected platforms */}
      {connected.length > 0 && (
        <section className="mb-8">
          <h2 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-3">
            Connected ({connected.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {connected.map((platform) => (
              <PlatformCard key={platform.platform} stats={platform} />
            ))}
          </div>
        </section>
      )}

      {/* Disconnected platforms */}
      {disconnected.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-3">
            Available to Connect ({disconnected.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {disconnected.map((platform) => (
              <PlatformCard key={platform.platform} stats={platform} />
            ))}
          </div>
        </section>
      )}

      {/* Sync history stub */}
      <section className="mt-8">
        <h2 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-3">
          Recent Sync History
        </h2>
        <Card padding="none">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border-default)]">
                {['Platform', 'Status', 'Records', 'Time'].map((h) => (
                  <th key={h} className="text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider px-5 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {[
                { platform: 'LeetCode',    status: 'Success', records: 12, ago: '30 min ago' },
                { platform: 'Codeforces',  status: 'Success', records:  3, ago: '2 hours ago' },
                { platform: 'GeeksforGeeks', status: 'Success', records:  1, ago: '5 hours ago' },
              ].map((row) => (
                <tr key={row.platform} className="hover:bg-[var(--bg-hover)] transition-colors">
                  <td className="px-5 py-3 font-medium text-[var(--text-primary)]">{row.platform}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-brand-400">
                      <span className="size-1.5 rounded-full bg-brand-500" />
                      {row.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-[var(--text-secondary)]">+{row.records} new</td>
                  <td className="px-5 py-3 text-[var(--text-muted)]">{row.ago}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>
    </div>
  );
}
