/** Placeholder cards with the same size as real ones, so nothing jumps on load. */
export function SkeletonCards({ count = 8, fluid }: { count?: number; fluid?: boolean }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={fluid ? 'card card--fluid' : 'card'} aria-hidden>
          <div className="card__media rounded bg-[#1f1f1f] animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />
        </div>
      ))}
    </>
  );
}
