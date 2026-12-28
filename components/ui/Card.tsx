import type { HTMLAttributes, ReactNode } from 'react';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  /** Adds a subtle glow on hover */
  hoverable?: boolean;
  padding?: 'sm' | 'md' | 'lg' | 'none';
};

type CardHeaderProps = {
  children: ReactNode;
  className?: string;
};

type CardTitleProps = {
  children: ReactNode;
  className?: string;
};

type CardContentProps = {
  children: ReactNode;
  className?: string;
};

const paddingStyles = {
  none: '',
  sm:   'p-4',
  md:   'p-5',
  lg:   'p-6',
};

export function Card({
  children,
  hoverable = false,
  padding = 'md',
  className = '',
  ...rest
}: CardProps): React.JSX.Element {
  return (
    <div
      {...rest}
      className={[
        'rounded-xl',
        'bg-[var(--bg-card)]',
        'border border-[var(--border-default)]',
        hoverable && 'transition-all duration-200 hover:border-[var(--border-strong)] hover:shadow-lg hover:shadow-black/20',
        paddingStyles[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }: CardHeaderProps): React.JSX.Element {
  return (
    <div className={['flex items-center justify-between mb-4', className].join(' ')}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }: CardTitleProps): React.JSX.Element {
  return (
    <h3 className={['text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider', className].join(' ')}>
      {children}
    </h3>
  );
}

export function CardContent({ children, className = '' }: CardContentProps): React.JSX.Element {
  return (
    <div className={className}>
      {children}
    </div>
  );
}
