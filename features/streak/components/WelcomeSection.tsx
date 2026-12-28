'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Flame } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { UserProfile, DashboardStatistics } from '@/lib/types/common';

type WelcomeSectionProps = {
  user:  UserProfile;
  stats: DashboardStatistics;
};

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function WelcomeSection({ user, stats }: WelcomeSectionProps): React.JSX.Element {
  // Defer new Date() to client to satisfy Next.js 16 prerender constraints
  const [greeting, setGreeting] = useState<string>('Welcome');

  // Calling setState in useEffect is the correct pattern for reading
  // browser-only Date.getHours() after hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGreeting(getGreeting(new Date().getHours()));
  }, []);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            {greeting}, {user.displayName} 👋
          </h1>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          You have been solving problems for{' '}
          <span className="font-semibold text-[var(--text-primary)]">{stats.totalSolved}</span>{' '}
          days. Keep the streak going!
        </p>

        {stats.currentStreak > 0 && (
          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 bg-brand-500/10 border border-brand-500/20 rounded-full px-3 py-1">
            <Flame size={13} />
            <span>{stats.currentStreak}-day streak active</span>
          </div>
        )}
      </div>

      <Link href="/problems/new">
        <Button variant="primary" size="md" leftIcon={<Plus size={16} />}>
          Add Problem
        </Button>
      </Link>
    </div>
  );
}
