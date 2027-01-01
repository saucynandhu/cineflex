import { Link } from 'react-router-dom';
import { User } from 'lucide-react';
import { SECTION_TITLE } from './SimilarGrid';
import { getImageUrl } from '../../lib/tmdb';
import { Cast } from '../../types/tmdb';

/** Faces that lead to everything else each person is in. */
export default function CastList({ cast }: { cast: Cast[] }) {
  if (cast.length === 0) return null;
  return (
    <section>
      <h2 className={SECTION_TITLE}>Cast</h2>
      <ul className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 py-1 md:-mx-12 md:px-12">
        {cast.slice(0, 20).map((person) => (
          <li key={person.id} className="w-20 flex-none md:w-24">
            <Link to={`/person/${person.id}`} className="group block text-center">
              <span className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-white/10 ring-white transition-shadow group-hover:ring-2 md:h-24 md:w-24">
                {person.profile_path
                  ? <img src={getImageUrl(person.profile_path, 'w185')} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
                  : <User size={28} className="text-white/40" aria-hidden />}
              </span>
              <span className="mt-2 line-clamp-2 text-xs font-semibold leading-tight">{person.name}</span>
              <span className="mt-0.5 line-clamp-2 text-[11px] leading-tight text-white/55">{person.character}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
