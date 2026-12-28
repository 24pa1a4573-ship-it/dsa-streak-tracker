import type { Metadata } from 'next';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { Plus, Search, Filter, ExternalLink, Zap, PenLine } from 'lucide-react';
import { mockRecentProblems } from '@/lib/mock-data';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Problem, Difficulty } from '@/lib/types/common';
import { PlatformLabel } from '@/lib/types/common';

export const metadata: Metadata = { title: 'Problems' };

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

// Duplicate mock data to simulate a fuller list
const allProblems: Problem[] = [...mockRecentProblems, ...mockRecentProblems.map((p) => ({ ...p, id: `${p.id}-b` }))];

export default function ProblemsPage(): React.JSX.Element {
  const easyCount  = allProblems.filter((p) => p.difficulty === 'easy').length;
  const mediumCount = allProblems.filter((p) => p.difficulty === 'medium').length;
  const hardCount   = allProblems.filter((p) => p.difficulty === 'hard').length;

  return (
    <div>
      <PageHeader
        title="Problems"
        description="Your complete solved problem log across all platforms."
        actions={
          <Link href="/problems/new">
            <Button variant="primary" size="md" leftIcon={<Plus size={16} />}>
              Add Problem
            </Button>
          </Link>
        }
      />

      {/* Stats summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total',  value: allProblems.length, color: 'text-[var(--text-primary)]' },
          { label: 'Easy',   value: easyCount,          color: 'text-brand-400'             },
          { label: 'Medium', value: mediumCount,         color: 'text-warning'               },
          { label: 'Hard',   value: hardCount,           color: 'text-error'                 },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl p-4 text-center"
          >
            <div className={['text-2xl font-bold tabular-nums', color].join(' ')}>{value}</div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Filters (UI only — no logic yet) */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            placeholder="Search problems..."
            className="w-full h-9 pl-9 pr-4 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-brand-500/50 transition-colors"
            readOnly
            aria-label="Search problems"
          />
        </div>
        <Button variant="secondary" size="md" leftIcon={<Filter size={15} />}>
          Filters
        </Button>
      </div>

      {/* Problem table */}
      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border-default)]">
                <th className="text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider px-5 py-3">Problem</th>
                <th className="text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider px-3 py-3 hidden sm:table-cell">Platform</th>
                <th className="text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider px-3 py-3">Difficulty</th>
                <th className="text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider px-3 py-3 hidden md:table-cell">Solved</th>
                <th className="text-left text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider px-3 py-3 hidden lg:table-cell">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {allProblems.map((problem) => (
                <tr
                  key={problem.id}
                  className="hover:bg-[var(--bg-hover)] transition-colors group"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className={['size-2 rounded-full shrink-0', platformDot[problem.platform] ?? 'bg-[var(--text-muted)]'].join(' ')} />
                      <span className="font-medium text-[var(--text-primary)] group-hover:text-brand-400 transition-colors truncate max-w-xs">
                        {problem.title}
                      </span>
                      {problem.url && (
                        <a
                          href={problem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--text-muted)] hover:text-brand-400 transition-colors opacity-0 group-hover:opacity-100 shrink-0"
                          aria-label="Open problem"
                        >
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[var(--text-secondary)] hidden sm:table-cell">
                    {PlatformLabel[problem.platform]}
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant={difficultyVariant(problem.difficulty)}>
                      {problem.difficulty ?? '—'}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-[var(--text-muted)] hidden md:table-cell">
                    {format(parseISO(problem.solvedAt), 'MMM d, yyyy')}
                  </td>
                  <td className="px-3 py-3 hidden lg:table-cell">
                    <span className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                      {problem.isAutoSynced ? (
                        <><Zap size={11} className="text-brand-400" /> Auto</>
                      ) : (
                        <><PenLine size={11} /> Manual</>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
