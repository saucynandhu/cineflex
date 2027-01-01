import { Star } from 'lucide-react';
import { MediaType, getAgeRating, getYear } from '../lib/media';
import { cn, formatRuntime, isUpcoming } from '../lib/utils';
import { MediaDetails } from '../types/tmdb';

/** One line of rating, year, length and age rating. */
export default function Facts({ data, type, className }: { data: MediaDetails; type: MediaType; className?: string }) {
  const seasons = data.number_of_seasons || 0;
  const length = type === 'tv' ? seasons > 0 && `${seasons} ${seasons === 1 ? 'Season' : 'Seasons'}` : formatRuntime(data.runtime);
  const age = getAgeRating(data);
  const rated = data.vote_average > 0 && !isUpcoming(data.release_date || data.first_air_date);
  return (
    <p className={cn('flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#bcbcbc]', className)}>
      {rated && (
        <span className="flex items-center gap-1 font-bold text-[#46d369]">
          <Star size={13} fill="currentColor" aria-hidden />
          <span className="sr-only">Rated </span>{data.vote_average.toFixed(1)}
        </span>
      )}
      <span>{getYear(data)}</span>
      {length && <span>{length}</span>}
      {age && <span className="border border-white/40 px-1.5 text-[0.85em] leading-snug" title="Age rating"><span className="sr-only">Age rating </span>{age}</span>}
    </p>
  );
}
