export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function TilesSkeleton({ n = 4 }: { n?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="card p-4">
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="mt-3 h-8 w-2/3" />
          <Skeleton className="mt-3 h-3 w-full" />
        </div>
      ))}
    </div>
  );
}

export function PanelSkeleton({ h = 'h-12' }: { h?: string }) {
  return (
    <div className="card p-4" role="status" aria-label="Loading">
      <Skeleton className="h-4 w-1/4" />
      <Skeleton className={`mt-4 w-full ${h}`} />
    </div>
  );
}
