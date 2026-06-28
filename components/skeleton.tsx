export function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-[30px] border border-[#e3ddd2] bg-white shadow-[0_18px_50px_rgba(0,0,0,0.04)]">
      <div className="h-56 w-full animate-pulse bg-[#eee7d8]" />
      <div className="space-y-4 p-5">
        <div className="flex gap-2">
          <div className="h-6 w-20 animate-pulse rounded-full bg-[#eee7d8]" />
          <div className="h-6 w-24 animate-pulse rounded-full bg-[#eee7d8]" />
        </div>
        <div className="space-y-2">
          <div className="h-5 w-3/4 animate-pulse rounded bg-[#eee7d8]" />
          <div className="h-3 w-full animate-pulse rounded bg-[#f3ede0]" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-[#f3ede0]" />
        </div>
        <div className="h-2.5 animate-pulse rounded-full bg-[#eee7d8]" />
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="space-y-3 rounded-2xl border border-[#e6dfd2] bg-white p-5">
      <div className="h-4 w-1/3 animate-pulse rounded bg-[#eee7d8]" />
      <div className="h-3 w-full animate-pulse rounded bg-[#f3ede0]" />
      <div className="h-3 w-2/3 animate-pulse rounded bg-[#f3ede0]" />
    </div>
  );
}
