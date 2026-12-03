export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 animate-pulse">
      <div className="aspect-[4/5] w-full rounded-2xl bg-zinc-100" />
      <div className="space-y-2">
        <div className="h-3 w-1/3 rounded bg-zinc-100" />
        <div className="h-4 w-3/4 rounded bg-zinc-100" />
        <div className="h-4 w-1/4 rounded bg-zinc-100" />
      </div>
    </div>
  );
}

export function TableRowSkeleton({ cols = 5 }: { cols?: number }) {
  return (
    <tr className="animate-pulse border-b border-zinc-100">
      {Array.from({ length: cols }).map((_, idx) => (
        <td key={idx} className="py-4 px-4">
          <div className="h-4 w-full max-w-[140px] rounded bg-zinc-100" />
        </td>
      ))}
    </tr>
  );
}
