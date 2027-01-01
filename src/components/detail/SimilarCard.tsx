import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus, Star } from 'lucide-react';
import CardImage from '../CardImage';
import { useCardArt } from '../../hooks/useCardArt';
import { useListToggle } from '../../hooks/useListToggle';
import { MediaType, getDetailPath, getTitle, getYear } from '../../lib/media';
import { isUpcoming } from '../../lib/utils';
import { MediaBase } from '../../types/tmdb';

/** A related title inside a title page: picture, facts and description in one card. */
export default function SimilarCard({ item, type }: { item: MediaBase; type: MediaType }) {
  const ref = useRef<HTMLElement>(null);
  const art = useCardArt(ref, item, type);
  const { inList, toggle } = useListToggle(item, type);
  const title = getTitle(item);
  const upcoming = isUpcoming(item.release_date || item.first_air_date);

  return (
    <article ref={ref} className="group relative flex flex-col overflow-hidden rounded bg-[#2f2f2f] transition-colors hover:bg-[#3a3a3a]">
      <div className="relative aspect-[2/3] bg-[#252525] sm:aspect-video">
        <CardImage key={art.src} art={art} title={title} />
      </div>
      <Link to={getDetailPath(type, item.id)} className="absolute inset-0 rounded" aria-label={title} />
      <div className="hidden flex-1 p-3.5 sm:block">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2.5 text-sm text-[#bcbcbc]">
            {upcoming ? 'Upcoming' : item.vote_average > 0 && (
              <span className="flex items-center gap-1 font-bold text-[#46d369]"><Star size={12} fill="currentColor" aria-hidden />{item.vote_average.toFixed(1)}</span>
            )}
            <span>{getYear(item)}</span>
          </p>
          <button type="button" onClick={toggle} className="btn-round relative z-10" aria-label={inList ? `Remove ${title} from My List` : `Add ${title} to My List`}>
            {inList ? <Check size={19} /> : <Plus size={19} />}
          </button>
        </div>
        <p className="mt-3 line-clamp-4 text-[13px] leading-normal text-[#d2d2d2]">{item.overview}</p>
      </div>
    </article>
  );
}
