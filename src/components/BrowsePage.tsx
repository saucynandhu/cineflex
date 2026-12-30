import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import MediaGrid from './MediaGrid';
import MediaRow from './MediaRow';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePagedMedia } from '../hooks/usePagedMedia';
import * as tmdb from '../lib/tmdb';
import { Genre, MediaBase } from '../types/tmdb';

export interface BrowseSection {
  title: string;
  /** Rows for a genre load themselves and link to the full genre. */
  genreId?: number;
  fetchFn?: () => Promise<MediaBase[]>;
}

interface BrowsePageProps {
  type: 'movie' | 'tv';
  title: string;
  sections: BrowseSection[];
}

export default function BrowsePage({ type, title, sections }: BrowsePageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [genres, setGenres] = useState<Genre[]>([]);
  const genreId = Number(searchParams.get('genre')) || null;
  const genreName = genres.find((genre) => genre.id === genreId)?.name;

  useDocumentTitle(genreName ? `${genreName} ${title}` : title);

  useEffect(() => {
    let active = true;
    // Without genres the page still works, just without the filter chips.
    tmdb.getGenres(type).then((list) => { if (active) setGenres(list); }).catch(console.error);
    return () => { active = false; };
  }, [type]);

  const fetchPage = useMemo(
    () => (genreId ? (page: number) => tmdb.discoverByGenre(type, genreId, page) : null),
    [type, genreId]
  );
  const media = usePagedMedia(fetchPage);

  const selectGenre = (id: number | null) => setSearchParams(id ? { genre: String(id) } : {}, { replace: true });

  return (
    <div className="pb-20 pt-24 md:pt-28">
      <h1 className="px-4 text-3xl font-black tracking-tight md:px-12 md:text-5xl">{title}</h1>

      <div className="no-scrollbar mb-6 mt-3 flex min-h-[60px] items-center gap-2 overflow-x-auto px-4 py-3 md:mb-8 md:px-12" role="group" aria-label="Filter by genre">
        {genres.length > 0 && (
          <>
            <button type="button" className="chip" aria-pressed={!genreId} onClick={() => selectGenre(null)}>All</button>
            {genres.map((genre) => (
              <button
                type="button"
                key={genre.id}
                className="chip"
                aria-pressed={genre.id === genreId}
                onClick={() => selectGenre(genre.id === genreId ? null : genre.id)}
              >
                {genre.name}
              </button>
            ))}
          </>
        )}
      </div>

      {genreId ? (
        <div className="px-4 md:px-12"><MediaGrid media={media} type={type} /></div>
      ) : (
        <div className="space-y-10 md:space-y-12">
          {sections.map((section) => (
            <MediaRow
              key={section.title}
              title={section.title}
              type={type}
              fetchFn={section.fetchFn ?? (() => tmdb.getByGenre(type, section.genreId!))}
              href={section.genreId ? `?genre=${section.genreId}` : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
