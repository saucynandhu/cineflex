import { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import MediaRow from '../MediaRow';
import { getCollection, getImageUrl } from '../../lib/tmdb';
import { formatDate } from '../../lib/utils';
import { MediaBase, MediaDetails } from '../../types/tmdb';

interface Collection {
  name: string;
  parts: MediaBase[];
}

/** The film series a movie belongs to, in release order. */
export function CollectionRow({ collectionId, currentId }: { collectionId: number; currentId: number }) {
  const [collection, setCollection] = useState<Collection | null>(null);

  useEffect(() => {
    let active = true;
    // Extra content: if it fails, the page is simply without it.
    getCollection(collectionId).then((data) => { if (active) setCollection(data); }).catch(console.error);
    return () => { active = false; };
  }, [collectionId]);

  const others = (collection?.parts || [])
    .filter((part) => part.id !== currentId && (part.backdrop_path || part.poster_path))
    .sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'));

  if (!collection || others.length === 0) return null;
  return <MediaRow title={`More from ${collection.name}`} items={others} type="movie" />;
}

export default function DetailsTab({ data, type }: { data: MediaDetails; type: 'movie' | 'tv' }) {
  const cast = data.credits?.cast.slice(0, 18) || [];
  const makers = type === 'tv'
    ? data.created_by || []
    : (data.credits?.crew || []).filter((person) => person.job === 'Director');

  const facts = [
    [type === 'tv' ? 'Created by' : 'Directed by', makers.map((person) => person.name).join(', ')],
    ['Genres', data.genres?.map((genre) => genre.name).join(', ')],
    [type === 'tv' ? 'First aired' : 'Released', (data.release_date || data.first_air_date) && formatDate(data.release_date || data.first_air_date)],
    ['Status', data.status],
  ].filter(([, value]) => value);

  return (
    <div className="space-y-12">
      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-white/60">{label}</dt>
            <dd className="mt-1 font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      {cast.length > 0 && (
        <section>
          <h2 className="mb-5 text-lg font-semibold text-[#e5e5e5] md:text-xl">Cast</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {cast.map((person) => (
              <li key={person.id} className="flex items-center gap-3">
                <span className="flex h-14 w-14 flex-none items-center justify-center overflow-hidden rounded-full bg-white/10">
                  {person.profile_path
                    ? <img src={getImageUrl(person.profile_path, 'w185')} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
                    : <User size={22} className="text-white/40" />}
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm font-semibold leading-tight">{person.name}</span>
                  <span className="mt-0.5 line-clamp-1 text-xs text-white/60">{person.character}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
