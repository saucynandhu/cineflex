import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, X } from 'lucide-react';
import MediaGrid from '../components/MediaGrid';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePagedMedia } from '../hooks/usePagedMedia';
import { getTrending, searchTitles } from '../lib/tmdb';

const TYPES = [
  { value: 'all', label: 'Everything' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'TV Shows' },
] as const;

type TypeFilter = (typeof TYPES)[number]['value'];

/** Shown before anything is typed, so the page is never empty. */
const fetchTrending = async () => ({ results: await getTrending('all'), total_pages: 1 });

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim();
  const typeParam = searchParams.get('type');
  const type: TypeFilter = typeParam === 'movie' || typeParam === 'tv' ? typeParam : 'all';
  const [text, setText] = useState(query);

  useDocumentTitle(query ? `"${query}"` : 'Search');

  // Follow the URL when it changes elsewhere, such as with the Back button.
  useEffect(() => {
    setText((current) => (current.trim() === query ? current : query));
  }, [query]);

  // Write to the URL once typing pauses, without adding a history entry per key.
  useEffect(() => {
    if (text.trim() === query) return;
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        if (text.trim()) prev.set('q', text.trim());
        else prev.delete('q');
        return prev;
      }, { replace: true });
    }, 350);
    return () => clearTimeout(timer);
    // `query` is left out so that following the URL above doesn't write it back.
  }, [text, setSearchParams]);

  const setType = (value: TypeFilter) => setSearchParams((prev) => {
    if (value === 'all') prev.delete('type');
    else prev.set('type', value);
    return prev;
  }, { replace: true });

  const fetchPage = useMemo(
    () => (query ? (page: number) => searchTitles(query, type, page) : fetchTrending),
    [query, type]
  );
  const media = usePagedMedia(fetchPage);
  const noResults = query && media.status === 'ready' && media.items.length === 0 && !media.hasMore;

  return (
    <div className="min-h-screen px-4 pb-20 pt-20 md:px-12 md:pt-24">
      <h1 className="sr-only">Search</h1>
      <div className="sticky top-16 z-30 -mx-4 mb-6 bg-[#141414] px-4 pb-4 pt-2 md:-mx-12 md:px-12">
        <form
          role="search"
          onSubmit={(event) => { event.preventDefault(); (document.activeElement as HTMLElement)?.blur(); }}
          className="flex h-14 items-center rounded border border-white/20 bg-[#1f1f1f] transition-colors focus-within:border-white/60"
        >
          <SearchIcon className="ml-4 flex-none text-white/60" size={20} aria-hidden />
          <input
            type="text"
            enterKeyHint="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Titles or people"
            aria-label="Search titles or people"
            className="h-full w-full min-w-0 bg-transparent px-3 text-base placeholder:text-white/50 md:text-lg"
            autoFocus
          />
          {text && (
            <button type="button" onClick={() => setText('')} className="flex h-12 w-12 flex-none items-center justify-center text-white/60 hover:text-white" aria-label="Clear search">
              <X size={20} />
            </button>
          )}
        </form>

        {query && (
          <div className="mt-3 flex gap-2" role="group" aria-label="Filter by type">
            {TYPES.map((option) => (
              <button type="button" key={option.value} className="chip" aria-pressed={type === option.value} onClick={() => setType(option.value)}>
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!query && <h2 className="mb-4 text-lg font-semibold text-[#e5e5e5] md:text-xl">Trending this week</h2>}

      {noResults ? (
        <div className="py-24 text-center">
          <p className="text-lg font-semibold">No matches for "{query}"</p>
          <p className="mt-2 text-sm text-white/60">
            {type === 'all' ? 'Check the spelling, or try an actor or director.' : 'Try searching everything instead.'}
          </p>
          {type !== 'all' && (
            <button type="button" className="btn btn-primary mt-6" onClick={() => setType('all')}>Search everything</button>
          )}
        </div>
      ) : (
        <MediaGrid media={media} type={query && type !== 'all' ? type : undefined} />
      )}
    </div>
  );
}
