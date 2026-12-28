'use client';

import { useState, useEffect } from 'react';
import { format, parseISO, addDays, getDay } from 'date-fns';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import type { DailyActivity } from '@/lib/types/common';

type ContributionHeatmapProps = {
  data: DailyActivity[];
};

type TooltipState = {
  x: number;
  y: number;
  date: string;
  count: number;
} | null;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getIntensityClass(count: number): string {
  if (count === 0) return 'bg-[#1c2847] border-white/[0.03]';
  if (count === 1) return 'bg-[#14532d] border-[#14532d]/30';
  if (count === 2) return 'bg-[#166534] border-[#166534]/30';
  if (count === 3) return 'bg-[#15803d] border-[#15803d]/40';
  if (count <= 5) return 'bg-[#16a34a] border-[#16a34a]/40';
  return 'bg-[#22c55e] border-[#22c55e]/50';
}

type HeatmapGridData = {
  weeks:       Date[][];
  monthLabels: { label: string; weekIndex: number }[];
  today:       Date;
};

function buildGrid(today: Date): HeatmapGridData {
  const startDate = addDays(today, -364);
  const gridStart = addDays(startDate, -getDay(startDate));

  const weeks: Date[][] = [];
  let cursor = gridStart;
  while (cursor <= today) {
    const week: Date[] = [];
    for (let d = 0; d < 7; d++) {
      week.push(addDays(cursor, d));
    }
    weeks.push(week);
    cursor = addDays(cursor, 7);
  }

  const monthLabels: { label: string; weekIndex: number }[] = [];
  let lastMonth = -1;
  weeks.forEach((week, i) => {
    const month = week[0]?.getMonth() ?? -1;
    if (month !== lastMonth) {
      monthLabels.push({ label: MONTHS[month] ?? '', weekIndex: i });
      lastMonth = month;
    }
  });

  return { weeks, monthLabels, today };
}

export function ContributionHeatmap({ data }: ContributionHeatmapProps): React.JSX.Element {
  const [tooltip, setTooltip] = useState<TooltipState>(null);
  const [grid, setGrid] = useState<HeatmapGridData | null>(null);

  // Defer new Date() to useEffect so Next.js prerender doesn't see it.
  // setState inside a mount-only useEffect is the correct hydration pattern.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGrid(buildGrid(new Date()));
  }, []);

  // Build a date → count lookup
  const activityMap = new Map<string, number>(
    data.map((d) => [d.date, d.count])
  );

  const totalProblems = data.reduce((sum, d) => sum + d.count, 0);
  const activeDays    = data.filter((d) => d.count > 0).length;

  function handleMouseEnter(e: React.MouseEvent, day: Date): void {
    const dateStr = format(day, 'yyyy-MM-dd');
    const count   = activityMap.get(dateStr) ?? 0;
    const rect    = (e.target as HTMLElement).getBoundingClientRect();
    setTooltip({ x: rect.left + rect.width / 2, y: rect.top, date: dateStr, count });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contribution Activity</CardTitle>
        <span className="text-xs text-[var(--text-muted)]">
          {totalProblems} problems · {activeDays} active days
        </span>
      </CardHeader>

      {/* Loading skeleton while grid builds client-side */}
      {!grid ? (
        <div className="h-[88px] rounded-md skeleton-shimmer" />
      ) : (
        <div className="overflow-x-auto pb-1" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div style={{ minWidth: 'max-content' }}>
            {/* Month labels */}
            <div className="flex mb-1 ml-8 gap-0">
              {grid.weeks.map((_, i) => {
                const label = grid.monthLabels.find((m) => m.weekIndex === i);
                return (
                  <div key={i} className="w-[11px] mr-[2px] text-[9px] text-[var(--text-muted)] leading-none shrink-0">
                    {label ? label.label : ''}
                  </div>
                );
              })}
            </div>

            <div className="flex gap-0">
              {/* Day labels */}
              <div className="flex flex-col gap-[2px] mr-1 mt-0">
                {DAY_LABELS.map((day, i) => (
                  <div
                    key={day}
                    className="h-[11px] text-[9px] text-[var(--text-muted)] leading-none flex items-center justify-end pr-1 w-7"
                    style={{ opacity: i % 2 === 0 ? 0 : 1 }}
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Week columns */}
              {grid.weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-[2px] mr-[2px]">
                  {week.map((day, di) => {
                    const dateStr  = format(day, 'yyyy-MM-dd');
                    const count    = activityMap.get(dateStr) ?? 0;
                    const isFuture = day > grid.today;

                    return (
                      <div
                        key={di}
                        onMouseEnter={(e) => !isFuture && handleMouseEnter(e, day)}
                        onMouseLeave={() => setTooltip(null)}
                        aria-label={isFuture ? undefined : `${dateStr}: ${count} problem${count !== 1 ? 's' : ''}`}
                        className={[
                          'size-[11px] rounded-sm border',
                          'transition-opacity duration-100',
                          isFuture
                            ? 'opacity-0 cursor-default'
                            : [getIntensityClass(count), 'cursor-pointer hover:opacity-80'].join(' '),
                        ].join(' ')}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center justify-end gap-2 mt-3">
        <span className="text-[10px] text-[var(--text-muted)]">Less</span>
        {[0, 1, 2, 3, 5, 6].map((v) => (
          <div key={v} className={['size-[11px] rounded-sm border', getIntensityClass(v)].join(' ')} />
        ))}
        <span className="text-[10px] text-[var(--text-muted)]">More</span>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{ left: tooltip.x, top: tooltip.y - 48, transform: 'translateX(-50%)' }}
        >
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-strong)] rounded-lg px-2.5 py-1.5 text-xs shadow-xl">
            <div className="font-semibold text-[var(--text-primary)]">
              {tooltip.count} problem{tooltip.count !== 1 ? 's' : ''}
            </div>
            <div className="text-[var(--text-muted)]">
              {format(parseISO(tooltip.date), 'MMM d, yyyy')}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
