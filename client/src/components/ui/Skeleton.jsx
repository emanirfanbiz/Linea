// Loading placeholder with a shimmer that only moves via transform.
export default function Skeleton({ className = '', ...rest }) {
  return <div aria-hidden="true" className={`skeleton bg-ash ${className}`} {...rest} />;
}

// Same proportions as the product card on prototype page 3 (3:4 photo + 2 lines).
export function ProductCardSkeleton() {
  return (
    <div role="status" aria-label="Loading product">
      <Skeleton className="aspect-[3/4] w-full" />
      <div className="space-y-2 bg-ash px-4 py-4">
        <Skeleton className="h-3 w-2/3 bg-white" />
        <Skeleton className="h-3 w-1/4 bg-white" />
      </div>
    </div>
  );
}
