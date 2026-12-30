import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import MediaCard from './MediaCard';
import { SkeletonCards } from './SkeletonCards';
import { getMediaType } from '../lib/media';
import { MediaBase, MediaCardItem } from '../types/tmdb';

interface MediaRowProps {
  title: string;
  /** Ready-made items. Leave out and pass `fetchFn` to load when scrolled near. */
  items?: MediaCardItem[];
  fetchFn?: () => Promise<MediaBase[]>;
  type?: 'movie' | 'tv' | 'all';
  listType?: 'continue_watching' | 'watch_later' | 'watched';
  onRemove?: (id: number, type: 'movie' | 'tv') => void;
  /** Page listing everything in this row. */
  href?: string;
}

export default function MediaRow({ title, items: givenItems, fetchFn, type, listType, onRemove, href }: MediaRowProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const fetchRef = useRef(fetchFn);
  fetchRef.current = fetchFn;

  const [fetched, setFetched] = useState<MediaBase[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [canScroll, setCanScroll] = useState({ left: false, right: false });

  const items = givenItems ?? fetched;

  const load = useCallback(async () => {
    if (!fetchRef.current) return;
    setFailed(false);
    try {
      setFetched(await fetchRef.current());
    } catch (err) {
      console.error(`Failed to load row: ${title}`, err);
      setFailed(true);
    }
  }, [title]);

  useEffect(() => {
    const section = sectionRef.current;
    if (givenItems || !section) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      load();
    }, { rootMargin: '400px' });
    observer.observe(section);
    return () => observer.disconnect();
  }, [!!givenItems, load]);

  const updateCanScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanScroll((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    updateCanScroll();
    window.addEventListener('resize', updateCanScroll);
    return () => window.removeEventListener('resize', updateCanScroll);
  }, [items, updateCanScroll]);

  const scroll = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.85 });
  };

  if (items && items.length === 0) return null;

  return (
    <section ref={sectionRef} className="media-row" aria-label={title}>
      <h2 className="mb-3 px-4 text-lg font-semibold text-[#e5e5e5] md:px-12 md:text-xl">
        {href ? (
          <Link to={href} className="group/title inline-flex items-center gap-1 transition-colors hover:text-white">
            {title}
            <ChevronRight
              size={20}
              aria-hidden
              className="text-[#E50914] transition-transform duration-300 group-hover/title:translate-x-1"
            />
          </Link>
        ) : title}
      </h2>

      {failed ? (
        <div className="mx-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md bg-white/5 px-4 py-5 text-sm text-white/70 md:mx-12">
          This row didn't load.
          <button type="button" onClick={load} className="inline-flex items-center gap-2 font-bold text-white hover:underline underline-offset-4">
            <RotateCcw size={15} /> Try again
          </button>
        </div>
      ) : (
        <div className="relative">
          <div
            ref={scrollerRef}
            onScroll={updateCanScroll}
            className="media-row__items px-4 md:px-12"
            aria-busy={!items}
          >
            {items ? items.map((item) => (
              <MediaCard
                key={`${getMediaType(item)}-${item.id}`}
                item={item}
                type={type}
                listType={listType}
                onRemove={onRemove}
              />
            )) : <SkeletonCards />}
          </div>

          {canScroll.left && (
            <button type="button" aria-label={`Scroll ${title} left`} onClick={() => scroll(-1)} className="media-row__arrow left-0">
              <ChevronLeft size={32} />
            </button>
          )}
          {canScroll.right && (
            <button type="button" aria-label={`Scroll ${title} right`} onClick={() => scroll(1)} className="media-row__arrow right-0">
              <ChevronRight size={32} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
