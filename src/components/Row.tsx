import { CSSProperties, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';

interface RowProps {
  title: string;
  /** Page listing everything in this row. */
  href?: string;
  /** Changes when the contents do, so the arrows are worked out again. */
  contentKey?: unknown;
  busy?: boolean;
  className?: string;
  style?: CSSProperties;
  sectionRef?: React.RefObject<HTMLElement | null>;
  /** Shown in place of the cards, such as an error. */
  notice?: ReactNode;
  children?: ReactNode;
}

/** A titled, sideways-scrolling row with page arrows and a page indicator. */
export default function Row({ title, href, contentKey, busy, className, style, sectionRef, notice, children }: RowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ page: 0, pages: 1, left: false, right: false });

  const update = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    const pages = Math.max(1, Math.ceil((el.scrollWidth - 8) / el.clientWidth));
    const page = right ? Math.min(pages - 1, Math.round(el.scrollLeft / el.clientWidth)) : pages - 1;
    setView((prev) => (prev.page === page && prev.pages === pages && prev.left === left && prev.right === right
      ? prev : { page, pages, left, right }));
  }, []);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [contentKey, update]);

  const scroll = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    // Whole cards only, so a page never starts with half a card.
    const card = el.firstElementChild as HTMLElement | null;
    const step = card ? card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0') : el.clientWidth;
    el.scrollBy({ left: direction * Math.max(1, Math.floor((el.clientWidth - 2 * parseFloat(getComputedStyle(el).paddingLeft) + 8) / step)) * step });
  };

  return (
    <section ref={sectionRef} className={cn('media-row', className)} style={style} aria-label={title}>
      <div className="relative z-[1] mb-2 flex items-end justify-between px-4 md:px-12">
        <h2 className="text-base font-bold text-[#e5e5e5] md:text-xl">
          {href ? (
            <Link to={href} className="group/title inline-flex items-baseline transition-colors hover:text-white">
              {title}
              <span className="ml-2 inline-flex items-center text-xs font-bold text-[#54b9c5] md:-translate-x-2 md:opacity-0 md:transition-all md:duration-300 md:group-hover/title:translate-x-0 md:group-hover/title:opacity-100 md:group-focus-visible/title:opacity-100">
                Explore All <ChevronRight size={14} strokeWidth={3} aria-hidden />
              </span>
            </Link>
          ) : title}
        </h2>
        {view.pages > 1 && (
          <div className="media-row__pages" aria-hidden>
            {Array.from({ length: view.pages }, (_, i) => <span key={i} className={cn(i === view.page && 'is-current')} />)}
          </div>
        )}
      </div>

      {notice ?? (
        <div className="relative flow-root">
          <div ref={scrollerRef} onScroll={update} className="media-row__items px-4 md:px-12" aria-busy={busy}>
            {children}
          </div>
          {view.left && (
            <button type="button" aria-label={`Scroll ${title} left`} onClick={() => scroll(-1)} className="media-row__arrow left-0 rounded-r">
              <ChevronLeft size={40} />
            </button>
          )}
          {view.right && (
            <button type="button" aria-label={`Scroll ${title} right`} onClick={() => scroll(1)} className="media-row__arrow right-0 rounded-l">
              <ChevronRight size={40} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
