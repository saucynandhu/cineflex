/** Placeholder cards with the same size as real ones, so nothing jumps on load. */
export function SkeletonCards({ count = 8, fluid }: { count?: number; fluid?: boolean }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={fluid ? 'card card--fluid' : 'card'} aria-hidden>
          <div className="aspect-video rounded-md bg-white/[0.07] animate-pulse" />
          <div className="card__caption">
            <div className="my-1 h-3 w-2/3 rounded bg-white/[0.07] animate-pulse" />
            <div className="mt-2 h-2.5 w-1/3 rounded bg-white/[0.05] animate-pulse" />
          </div>
        </div>
      ))}
    </>
  );
}
