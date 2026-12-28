'use client';

import { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import type { WeeklyChartPoint, MonthlyChartPoint } from '@/lib/types/common';

type ActivityChartProps = {
  weeklyData:  WeeklyChartPoint[];
  monthlyData: MonthlyChartPoint[];
};

type TabValue = 'weekly' | 'monthly';

// Recharts v3 tooltip props use a payload array of objects with value and name
type TooltipPayload = TooltipProps<number, string> & {
  payload?: Array<{ value: number }>;
  label?: string;
  active?: boolean;
};

function CustomTooltip({ active, payload, label }: TooltipPayload): React.JSX.Element | null {
  if (!active || !payload?.length) return null;
  const value = payload[0]?.value ?? 0;
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border-strong)] rounded-lg px-3 py-2 shadow-xl text-xs">
      <div className="font-semibold text-[var(--text-primary)]">{value} problem{value !== 1 ? 's' : ''}</div>
      {label && <div className="text-[var(--text-muted)]">{label}</div>}
    </div>
  );
}

// Normalise both data shapes to a plain object Recharts can consume
type ChartRow = { label: string; count: number };

function toChartRows(
  data: WeeklyChartPoint[] | MonthlyChartPoint[],
  tab: TabValue,
): ChartRow[] {
  return data.map((d) => ({
    label: tab === 'weekly' ? (d as WeeklyChartPoint).day : (d as MonthlyChartPoint).week,
    count: d.count,
  }));
}

export function ActivityChart({ weeklyData, monthlyData }: ActivityChartProps): React.JSX.Element {
  const [tab, setTab] = useState<TabValue>('weekly');

  const rows      = toChartRows(tab === 'weekly' ? weeklyData : monthlyData, tab);
  const maxCount  = Math.max(...rows.map((r) => r.count), 0);
  const total     = rows.reduce((sum, r) => sum + r.count, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity</CardTitle>
        <div className="flex items-center gap-1 bg-[var(--bg-hover)] rounded-lg p-0.5">
          {(['weekly', 'monthly'] as TabValue[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={[
                'px-3 py-1 rounded-md text-xs font-medium transition-all duration-150 capitalize',
                tab === t
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
              ].join(' ')}
            >
              {t}
            </button>
          ))}
        </div>
      </CardHeader>

      <div className="flex items-baseline gap-3 mb-4">
        <span className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">{total}</span>
        <span className="text-xs text-[var(--text-muted)]">
          problems this {tab === 'weekly' ? 'week' : 'period'}
        </span>
      </div>

      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
            barCategoryGap="30%"
          >
            <CartesianGrid
              vertical={false}
              stroke="rgba(255,255,255,0.05)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              domain={[0, Math.max(maxCount + 2, 10)]}
              allowDecimals={false}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
            />
            <Bar
              dataKey="count"
              fill="var(--accent)"
              radius={[3, 3, 0, 0]}
              maxBarSize={32}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
