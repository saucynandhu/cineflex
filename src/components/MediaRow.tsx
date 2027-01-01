import { useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import MediaCard from './MediaCard';
import Row from './Row';
import { SkeletonCards } from './SkeletonCards';
import { useRowData } from '../hooks/useRowData';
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
  href?: string;
  /** Red label on every card, such as "New Episode". */
  badge?: string;
}

export function RowError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded bg-white/5 px-4 py-5 text-sm text-white/70 md:mx-12">
      This row didn't load.
      <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 font-bold text-white underline-offset-4 hover:underline">
        <RotateCcw size={15} /> Try again
      </button>
    </div>
  );
}

export default function MediaRow({ title, items: givenItems, fetchFn, type, listType, onRemove, href, badge }: MediaRowProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { data, failed, retry } = useRowData(sectionRef, givenItems ? undefined : fetchFn);
  const items = givenItems ?? data;

  if (items && items.length === 0) return null;

  return (
    <Row title={title} href={href} contentKey={items} busy={!items} sectionRef={sectionRef} notice={failed ? <RowError onRetry={retry} /> : undefined}>
      {items ? items.map((item) => (
        <MediaCard
          key={`${getMediaType(item)}-${item.id}`}
          item={item}
          type={type}
          listType={listType}
          onRemove={onRemove}
          badge={badge}
        />
      )) : <SkeletonCards />}
    </Row>
  );
}
