import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { User } from 'lucide-react';
import ErrorMessage from '../components/ErrorMessage';
import MediaCard from '../components/MediaCard';
import { GRID_CLASS } from '../components/MediaGrid';
import { SkeletonCards } from '../components/SkeletonCards';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { MediaType, getFilmography, getMediaType } from '../lib/media';
import { getImageUrl, getPerson } from '../lib/tmdb';
import { cn, formatDate } from '../lib/utils';
import { PersonDetails } from '../types/tmdb';

const MAX_TITLES = 60;
const TYPES = [['all', 'Everything'], ['movie', 'Movies'], ['tv', 'Shows']] as const;

export default function Person() {
  const { id = '' } = useParams();
  return <PersonView key={id} id={id} />;
}

/** Who someone is, and everything they are in. */
function PersonView({ id }: { id: string }) {
  const [person, setPerson] = useState<PersonDetails | null>(null);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [type, setType] = useState<'all' | MediaType>('all');
  useDocumentTitle(person?.name);

  const load = useCallback(() => {
    setFailed(false);
    getPerson(id).then(setPerson).catch((err) => {
      console.error('Failed to load person:', err);
      setFailed(true);
    });
  }, [id]);
  useEffect(load, [load]);

  const titles = useMemo(() => (person ? getFilmography(person) : []), [person]);
  const shown = titles.filter((item) => type === 'all' || getMediaType(item) === type).slice(0, MAX_TITLES);

  if (failed) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <ErrorMessage message="This page didn't load. Check your connection and try again." onRetry={load} />
      </div>
    );
  }

  const life = person && [
    person.birthday && `Born ${formatDate(person.birthday)}`,
    person.deathday && `Died ${formatDate(person.deathday)}`,
    person.place_of_birth,
  ].filter(Boolean).join(' · ');

  return (
    <div className="min-h-screen px-4 pb-20 pt-24 md:px-12 md:pt-28" aria-busy={!person}>
      <div className="flex items-start gap-5 md:gap-8">
        <div className="flex aspect-[2/3] w-24 flex-none items-center justify-center overflow-hidden rounded bg-[#1f1f1f] md:w-44">
          {person?.profile_path
            ? <img src={getImageUrl(person.profile_path, 'w342')} alt="" className="h-full w-full object-cover" />
            : person && <User size={40} className="text-white/30" aria-hidden />}
        </div>
        <div className="min-w-0 max-w-3xl">
          <h1 className="text-2xl font-bold md:text-4xl">{person?.name ?? <span className="block h-9 w-56 animate-pulse rounded bg-[#1f1f1f]" />}</h1>
          {life && <p className="mt-1.5 text-sm text-white/60">{life}</p>}
          {person?.biography && (
            <>
              <p className={cn('mt-3 whitespace-pre-line text-sm leading-relaxed text-[#d2d2d2]', !expanded && 'line-clamp-4')}>{person.biography}</p>
              {person.biography.length > 320 && (
                <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="mt-1 py-1 text-sm font-bold text-white/70 hover:text-white">
                  {expanded ? 'Show less' : 'Read more'}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="mb-6 mt-9 flex gap-2" role="group" aria-label="Filter by type">
        {TYPES.map(([value, label]) => (
          <button type="button" key={value} className="chip" aria-pressed={type === value} onClick={() => setType(value)}>{label}</button>
        ))}
      </div>
      <div className={GRID_CLASS}>
        {person ? shown.map((item) => <MediaCard key={`${item.media_type}-${item.id}`} item={item} fluid />) : <SkeletonCards count={12} fluid />}
      </div>
      {person && shown.length === 0 && <p className="py-10 text-white/60">Nothing to show here.</p>}
    </div>
  );
}
