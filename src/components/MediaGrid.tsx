import { useEffect, useRef } from 'react';
import MediaCard from './MediaCard';
import ErrorMessage from './ErrorMessage';
import { SkeletonCards } from './SkeletonCards';
import { usePagedMedia } from '../hooks/usePagedMedia';
import { getMediaType } from '../lib/media';

export const GRID_CLASS = 'grid grid-cols-3 gap-x-[7px] gap-y-4 md:grid-cols-4 md:gap-y-10 min-[68.75rem]:grid-cols-5 min-[87.5rem]:grid-cols-6';

interface MediaGridProps {
  media: ReturnType<typeof usePagedMedia>;
  type?: 'movie' | 'tv';
}

/** A grid of titles that keeps loading as the user nears the end. */
export default function MediaGrid({ media, type }: MediaGridProps) {
  const { items, status, moreStatus, hasMore, retry, loadMore } = media;
  const sentinelRef = useRef<HTMLDivElement>(null);
  // After a failure, wait for the user to retry instead of hammering the API.
  const autoLoad = hasMore && moreStatus === 'idle';

  useEffect(() => {
    if (!autoLoad || !sentinelRef.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) loadMore();
    }, { rootMargin: '600px' });
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [autoLoad, loadMore]);

  if (status === 'error') {
    return <ErrorMessage message="These titles didn't load. Check your connection and try again." onRetry={retry} />;
  }

  return (
    <>
      <div className={GRID_CLASS} aria-busy={status === 'loading'}>
        {status === 'loading' ? <SkeletonCards count={18} fluid /> : items.map((item) => (
          <MediaCard key={`${getMediaType(item, type)}-${item.id}`} item={item} type={type} fluid />
        ))}
        {moreStatus === 'loading' && <SkeletonCards count={6} fluid />}
      </div>
      <div ref={sentinelRef} className="h-px" />
      {moreStatus === 'error' && (
        <div className="py-8 text-center text-sm text-white/70">
          More titles didn't load.{' '}
          <button type="button" onClick={loadMore} className="font-bold text-white underline underline-offset-4">Try again</button>
        </div>
      )}
    </>
  );
}
