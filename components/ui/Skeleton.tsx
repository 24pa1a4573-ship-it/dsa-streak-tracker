type SkeletonProps = {
  className?: string;
  width?: string;
  height?: string;
};

export function Skeleton({ className = '', width, height }: SkeletonProps): React.JSX.Element {
  return (
    <div
      className={['rounded-md skeleton-shimmer', className].join(' ')}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

export function SkeletonText({ lines = 1, className = '' }: { lines?: number; className?: string }): React.JSX.Element {
  return (
    <div className={['space-y-2', className].join(' ')}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          className={['h-4', i === lines - 1 && lines > 1 ? 'w-3/4' : 'w-full'].join(' ')}
        />
      ))}
    </div>
  );
}
