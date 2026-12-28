import type { ReactNode } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card } from '@/components/ui/Card';

type StatCardProps = {
  title: string;
  value: number | string;
  icon: ReactNode;
  iconColor?: string;
  iconBg?: string;
  /** Percentage change relative to previous period. Positive = up, negative = down. */
  changePercent?: number;
  changeLabel?: string;
  unit?: string;
};

export function StatCard({
  title,
  value,
  icon,
  iconColor = 'text-brand-400',
  iconBg = 'bg-brand-500/10',
  changePercent,
  changeLabel = 'vs last month',
  unit,
}: StatCardProps): React.JSX.Element {
  const isPositive = changePercent !== undefined && changePercent > 0;
  const isNegative = changePercent !== undefined && changePercent < 0;
  const isNeutral  = changePercent !== undefined && changePercent === 0;

  return (
    <Card hoverable className="relative overflow-hidden">
      {/* Subtle top glow */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-500/20 to-transparent" />

      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider truncate">
            {title}
          </p>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {typeof value === 'number' ? value.toLocaleString() : value}
            </span>
            {unit && (
              <span className="text-sm text-[var(--text-muted)]">{unit}</span>
            )}
          </div>
        </div>

        <div className={['flex items-center justify-center size-10 rounded-xl shrink-0', iconBg].join(' ')}>
          <span className={iconColor}>{icon}</span>
        </div>
      </div>

      {changePercent !== undefined && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          {isPositive && (
            <>
              <TrendingUp size={13} className="text-brand-400 shrink-0" />
              <span className="text-brand-400 font-medium">+{changePercent}%</span>
            </>
          )}
          {isNegative && (
            <>
              <TrendingDown size={13} className="text-error shrink-0" />
              <span className="text-error font-medium">{changePercent}%</span>
            </>
          )}
          {isNeutral && (
            <>
              <Minus size={13} className="text-[var(--text-muted)] shrink-0" />
              <span className="text-[var(--text-muted)] font-medium">0%</span>
            </>
          )}
          <span className="text-[var(--text-muted)]">{changeLabel}</span>
        </div>
      )}
    </Card>
  );
}
