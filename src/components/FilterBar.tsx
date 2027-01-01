import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { COUNTRIES, FilterKey, Filters, SERVICES, SORTS, genreOptions, yearOptions } from '../lib/discover';
import { MediaType } from '../lib/media';
import { getGenres } from '../lib/tmdb';
import { Genre } from '../types/tmdb';

interface FilterBarProps {
  type: MediaType;
  filters: Filters;
  onChange: (key: FilterKey, value: string) => void;
  onClear: () => void;
  /** Filters that make no sense on this page. */
  hide?: FilterKey[];
  hiddenGenre?: number;
}

const serviceOptions = SERVICES.map((service) => [service.slug, service.name] as const);

/** Dropdowns that narrow a page down. Empty values mean "any". */
export default function FilterBar({ type, filters, onChange, onClear, hide = [], hiddenGenre }: FilterBarProps) {
  const [genres, setGenres] = useState<Genre[]>([]);
  useEffect(() => {
    let active = true;
    // Without genres the other filters still work.
    getGenres(type).then((list) => { if (active) setGenres(list); }).catch(console.error);
    return () => { active = false; };
  }, [type]);

  const selects: [FilterKey, string, readonly (readonly [string, string])[]][] = [
    ['genre', 'Genres', genreOptions(genres, hiddenGenre)],
    ['year', 'Year', yearOptions()],
    ['service', 'Service', serviceOptions],
    ['country', 'Country', COUNTRIES],
    ['sort', 'Most popular', SORTS.filter(([id]) => id !== 'popular')],
  ];

  return (
    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-1" role="group" aria-label="Filters">
      {selects.filter(([key]) => !hide.includes(key)).map(([key, label, options]) => (
        <span key={key} className="relative flex-none">
          <select
            value={filters[key] ?? ''}
            onChange={(event) => onChange(key, event.target.value)}
            aria-label={key === 'sort' ? 'Sort by' : label}
            className="select max-w-44 truncate"
          >
            <option value="">{label}</option>
            {/* Shown until the genre names arrive */}
            {filters[key] && !options.some(([value]) => value === filters[key]) && <option value={filters[key]}>…</option>}
            {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
          <ChevronDown size={15} strokeWidth={3} className="pointer-events-none absolute right-2.5 top-[10px]" aria-hidden />
        </span>
      ))}
      {Object.keys(filters).length > 0 && (
        <button type="button" onClick={onClear} className="flex-none px-2 py-1.5 text-sm font-semibold text-white/70 hover:text-white">Clear</button>
      )}
    </div>
  );
}
