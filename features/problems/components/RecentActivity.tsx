'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatDistanceToNow, parseISO, format } from 'date-fns';
import { ExternalLink, Zap, PenLine, ArrowRight } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { Problem, Difficulty } from '@/lib/types/common';
import { PlatformLabel } from '@/lib/types/common';

type RecentActivityProps = {
  problems: Problem[];
  limit?:   number;
};

function difficultyVariant(d: Difficulty | undefined): 'easy' | 'medium' | 'hard' | 'default' {
  if (d === 'easy')   return 'easy';
  if (d === 'medium') return 'medium';
  if (d === 'hard')   return 'hard';
  return 'default';
}

const platformDot: Record<string, string> = {
  leetcode:      'bg-[#FFA116]',
  codeforces:    'bg-[#318CE7]',
  geeksforgeeks: 'bg-[#2F8D46]',
  hackerrank:    'bg-[#2EC866]',
  manual:        'bg-[var(--text-muted)]',
};

function RelativeTime({ dateStr }: { dateStr: string }): React.JSX.Element {
  // Render a stable server-safe value on first pass, then update on client.
  const [label, setLabel] = useState<string>(() => format(parseISO(dateStr), 'MMM d'));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLabel(formatDistanceToNow(parseISO(dateStr), { addSuffix: true }));
  }, [dateStr]);

  return <span>{label}</span>;
}

export function RecentActivity({ problems, limit = 8 }: RecentActivityProps): React.JSX.Element {
  const visible = problems.slice(0, limit);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
        <Link
          href="/problems"
          className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 transition-colors"
        >
          View all <ArrowRight size={12} />
        </Link>
      </CardHeader>

      {visible.length === 0 ? (
        <div className="py-8 text-center text-sm text-[var(--text-muted)]">
          No problems logged yet. Add your first one!
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)]">
          {visible.map((problem) => (
            <li key={problem.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start gap-3">
                {/* Platform indicator dot */}
                <div className="mt-1.5 shrink-0">
                  <span
                    className={['size-2 rounded-full block', platformDot[problem.platform] ?? 'bg-[var(--text-muted)]'].join(' ')}
                    title={PlatformLabel[problem.platform]}
                  />
                </div>

                {/* Problem info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {problem.title}
                      </span>
                      {problem.url && (
                        <a
                          href={problem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${problem.title}`}
                          className="text-[var(--text-muted)] hover:text-brand-400 transition-colors shrink-0"
                        >
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                    <Badge variant={difficultyVariant(problem.difficulty)} className="shrink-0">
                      {problem.difficulty ?? 'unknown'}
                    </Badge>
                  </div>

                  <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span>{PlatformLabel[problem.platform]}</span>
                    <span>·</span>
                    <RelativeTime dateStr={problem.solvedAt} />
                    <span>·</span>
                    <span
                      className="flex items-center gap-0.5"
                      title={problem.isAutoSynced ? 'Synced from platform' : 'Manually logged'}
                    >
                      {problem.isAutoSynced ? (
                        <><Zap size={10} className="text-brand-400" /> Auto</>
                      ) : (
                        <><PenLine size={10} /> Manual</>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
