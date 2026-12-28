import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'Add Problem' };

export default function NewProblemPage(): React.JSX.Element {
  return (
    <div>
      <div className="mb-6">
        <Link
          href="/problems"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors mb-4"
        >
          <ArrowLeft size={14} /> Back to Problems
        </Link>
        <PageHeader
          title="Add Problem"
          description="Manually log a problem you solved."
        />
      </div>

      <Card className="max-w-xl">
        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Problem Title <span className="text-error">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Two Sum"
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-brand-500/50 transition-colors"
            />
          </div>

          {/* Platform + Difficulty */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                Platform <span className="text-error">*</span>
              </label>
              <select className="w-full h-10 px-3 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-brand-500/50 transition-colors">
                <option value="">Select…</option>
                <option value="leetcode">LeetCode</option>
                <option value="codeforces">Codeforces</option>
                <option value="geeksforgeeks">GeeksforGeeks</option>
                <option value="hackerrank">HackerRank</option>
                <option value="manual">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                Difficulty
              </label>
              <select className="w-full h-10 px-3 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-brand-500/50 transition-colors">
                <option value="">Unknown</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* URL */}
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Problem URL
            </label>
            <input
              type="url"
              placeholder="https://leetcode.com/problems/two-sum/"
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-brand-500/50 transition-colors"
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Date Solved <span className="text-error">*</span>
            </label>
            <input
              type="date"
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-brand-500/50 transition-colors"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button variant="primary" className="flex-1">
              Save Problem
            </Button>
            <Link href="/problems">
              <Button variant="secondary">Cancel</Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
