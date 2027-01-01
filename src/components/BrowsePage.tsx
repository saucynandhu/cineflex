import { ReactNode, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import FilterBar from './FilterBar';
import HeroSection from './HeroSection';
import MediaGrid from './MediaGrid';
import MediaRow from './MediaRow';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePagedMedia } from '../hooks/usePagedMedia';
import { DiscoverParams, FilterKey, readFilters, toDiscoverParams } from '../lib/discover';
import { MediaType } from '../lib/media';
import * as tmdb from '../lib/tmdb';
import { cn } from '../lib/utils';
import { MediaBase } from '../types/tmdb';

export interface BrowseSection {
  title: string;
  /** Rows for a genre load themselves and link to the full genre. */
  genreId?: number;
  fetchFn?: () => Promise<MediaBase[]>;
}

interface BrowsePageProps {
  title: string;
  heading?: ReactNode;
  type: MediaType;
  /** Let people switch between series and movies; `type` is then only the starting point. */
  switchable?: boolean;
  /** What the whole page is about, such as one streaming service. Keep it stable between renders. */
  base?: DiscoverParams;
  /** Rows shown until a filter is used. Without them the page is always a grid. */
  sections?: (type: MediaType) => BrowseSection[];
  hideFilters?: FilterKey[];
  hiddenGenre?: number;
}

const TYPES = [['tv', 'Shows'], ['movie', 'Movies']] as const;

export default function BrowsePage({ title, heading, type: defaultType, switchable, base, sections, hideFilters, hiddenGenre }: BrowsePageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const typeParam = searchParams.get('type');
  const type: MediaType = switchable && (typeParam === 'movie' || typeParam === 'tv') ? typeParam : defaultType;
  const search = searchParams.toString();
  const filters = useMemo(() => readFilters(new URLSearchParams(search)), [search]);
  const showGrid = !sections || Object.keys(filters).length > 0;

  useDocumentTitle(title);

  const fetchPage = useMemo(
    () => (showGrid ? (page: number) => tmdb.discover(type, toDiscoverParams(type, filters, base), page) : null),
    [showGrid, type, filters, base]
  );
  const media = usePagedMedia(fetchPage);

  const update = (change: (params: URLSearchParams) => void) => setSearchParams((prev) => {
    change(prev);
    return prev;
  }, { replace: true });

  const setFilter = (key: FilterKey, value: string) => update((params) => {
    if (value) params.set(key, value);
    else params.delete(key);
  });
  const clear = () => setSearchParams(type === defaultType ? {} : { type }, { replace: true });
  const setType = (next: MediaType) => update((params) => {
    params.set('type', next);
    // Movies and series have different genre lists.
    params.delete('genre');
  });

  const rows = sections?.(type) ?? [];
  const empty = showGrid && media.status === 'ready' && media.items.length === 0 && !media.hasMore;

  return (
    <div className="pb-20">
      <div className={cn('z-20 flex flex-col gap-x-8 gap-y-2 px-4 pt-20 md:px-12 lg:flex-row lg:items-center', showGrid ? 'relative pb-6 md:pb-8' : 'relative md:absolute md:inset-x-0')}>
        {heading ?? <h1 className="text-2xl font-bold md:text-4xl">{title}</h1>}
        {switchable && (
          <div className="flex gap-2" role="group" aria-label="Shows or movies">
            {TYPES.map(([value, label]) => (
              <button type="button" key={value} className="chip" aria-pressed={type === value} onClick={() => setType(value)}>{label}</button>
            ))}
          </div>
        )}
        <FilterBar type={type} filters={filters} onChange={setFilter} onClear={clear} hide={hideFilters} hiddenGenre={hiddenGenre} />
      </div>

      {showGrid ? (
        <div className="px-4 md:px-12">
          {empty ? (
            <div className="py-24 text-center">
              <p className="text-lg font-semibold">Nothing matches these filters</p>
              <button type="button" className="btn btn-primary mt-6" onClick={clear}>Clear filters</button>
            </div>
          ) : <MediaGrid media={media} type={type} />}
        </div>
      ) : (
        <>
          <div className="-mt-16 md:mt-0"><HeroSection key={type} type={type} fetchFn={rows[0].fetchFn!} /></div>
          <div className="rows">
            {rows.map((section) => (
              <MediaRow
                key={`${type}-${section.title}`}
                title={section.title}
                type={type}
                fetchFn={section.fetchFn ?? (async () => (await tmdb.discover(type, toDiscoverParams(type, { genre: String(section.genreId) }, base))).results)}
                href={section.genreId ? `?${switchable ? `type=${type}&` : ''}genre=${section.genreId}` : undefined}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
