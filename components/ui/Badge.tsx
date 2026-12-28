import type { ReactNode } from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'easy' | 'medium' | 'hard';

type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
  dot?: boolean;
};

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-default)]',
  success: 'bg-brand-500/10 text-brand-400 border border-brand-500/20',
  warning: 'bg-warning/10 text-warning border border-warning/20',
  error:   'bg-error/10 text-error border border-error/20',
  info:    'bg-info/10 text-info border border-info/20',
  easy:    'bg-brand-500/10 text-brand-400 border border-brand-500/20',
  medium:  'bg-warning/10 text-warning border border-warning/20',
  hard:    'bg-error/10 text-error border border-error/20',
};

export function Badge({
  children,
  variant = 'default',
  className = '',
  dot = false,
}: BadgeProps): React.JSX.Element {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5',
        'text-xs font-medium',
        variantStyles[variant],
        className,
      ].join(' ')}
    >
      {dot && (
        <span
          className="size-1.5 rounded-full bg-current"
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
