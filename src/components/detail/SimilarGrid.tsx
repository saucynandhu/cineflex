import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import SimilarCard from './SimilarCard';
import { MediaType, getMediaType } from '../../lib/media';
import { getCollection } from '../../lib/tmdb';
import { cn } from '../../lib/utils';
import { MediaBase } from '../../types/tmdb';

const FIRST_SHOWN = 9;

export const SECTION_TITLE = 'mb-4 mt-10 text-xl font-bold md:text-2xl';

/** Round button on a line, for opening up a shortened list. */
export function ExpandButton({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  return (
    <div className="relative mt-3 flex h-10 items-center justify-center before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-[#404040]">
      <button type="button" onClick={onToggle} className="btn-round relative bg-[#2a2a2a]" aria-label={expanded ? 'Show less' : 'Show more'} aria-expanded={expanded}>
        <ChevronDown size={22} className={cn('transition-transform', expanded && 'rotate-180')} />
      </button>
    </div>
  );
}

export default function SimilarGrid({ title, items, type }: { title: string; items: MediaBase[]; type: MediaType }) {
  const [expanded, setExpanded] = useState(false);
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className={SECTION_TITLE}>{title}</h2>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {items.slice(0, expanded ? undefined : FIRST_SHOWN).map((item) => (
          <SimilarCard key={item.id} item={item} type={getMediaType(item, type)} />
        ))}
      </div>
      {items.length > FIRST_SHOWN && <ExpandButton expanded={expanded} onToggle={() => setExpanded(!expanded)} />}
    </section>
  );
}

/** The film series a movie belongs to, in release order. */
export function CollectionGrid({ collectionId, currentId }: { collectionId: number; currentId: number }) {
  const [collection, setCollection] = useState<{ name: string; parts: MediaBase[] } | null>(null);

  useEffect(() => {
    let active = true;
    // Extra content: if it fails, the page is simply without it.
    getCollection(collectionId).then((data) => { if (active) setCollection(data); }).catch(console.error);
    return () => { active = false; };
  }, [collectionId]);

  const others = (collection?.parts || [])
    .filter((part) => part.id !== currentId && (part.backdrop_path || part.poster_path))
    .sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'));
  return collection ? <SimilarGrid title={`More from ${collection.name}`} items={others} type="movie" /> : null;
}
