import { Genre } from '../types/tmdb';
import { MediaType } from './media';

/** Streaming catalogues differ per country; TMDB's US data is the most complete. */
const REGION = 'US';
/** Ratings from a handful of votes would put unknown titles first. */
const MIN_VOTES_FOR_RATING = 300;
const MIN_VOTES_FOR_NEWEST = 5;

export type DiscoverParams = Record<string, string | number>;

export interface StreamingService {
  slug: string;
  name: string;
  /** TMDB provider ids; some services are listed as several plans. */
  providers: string;
  logo: string;
}

export const SERVICES: StreamingService[] = [
  { slug: 'netflix', name: 'Netflix', providers: '8', logo: '/gkBLKY6aHLKHmlyUlZW21l6hW4X.png' },
  { slug: 'prime', name: 'Prime Video', providers: '9', logo: '/hZcSuXWwGHuXFqlxbDa4Vg4ry3S.png' },
  { slug: 'disney', name: 'Disney+', providers: '337', logo: '/iLCmLLMD70OxdD9URgc9pHUpwV.png' },
  { slug: 'max', name: 'HBO Max', providers: '1899', logo: '/726xnvmkuvv7jkz1byAdffROEX4.png' },
  { slug: 'apple', name: 'Apple TV', providers: '350', logo: '/aeDW7YrusPzEnc2KJIptzfdxR4F.png' },
  { slug: 'hulu', name: 'Hulu', providers: '15', logo: '/liS0wrb71JJQaA3aAx1CqdXl04v.png' },
  { slug: 'paramount', name: 'Paramount+', providers: '2303|2616|531', logo: '/g4Y6n2mUMQbkhEVvZwMKBLLRRTU.png' },
  { slug: 'peacock', name: 'Peacock', providers: '386|387', logo: '/2ugN55zrPQldjWB3nATmI0Gq0Gx.png' },
  { slug: 'crunchyroll', name: 'Crunchyroll', providers: '283', logo: '/9TI3yfZq3DrTtLFKD7nNULgOLCf.png' },
  { slug: 'starz', name: 'Starz', providers: '43', logo: '/zkkd3PT46wNOzXRXm2ECvqrIFam.png' },
  { slug: 'amc', name: 'AMC+', providers: '526', logo: '/1ptgGXMmHcywlZqw23YcUXbz8NH.png' },
];

export const getService = (slug: string | null | undefined) => SERVICES.find((service) => service.slug === slug);

export const serviceParams = (service: StreamingService): DiscoverParams => ({
  watch_region: REGION,
  with_watch_providers: service.providers,
  with_watch_monetization_types: 'flatrate',
});

export const ANIME_PARAMS: DiscoverParams = { with_genres: '16', with_original_language: 'ja' };
export const ANIMATION_GENRE = 16;

export const COUNTRIES = [
  ['US', 'United States'], ['GB', 'United Kingdom'], ['IN', 'India'], ['KR', 'South Korea'], ['JP', 'Japan'],
  ['ES', 'Spain'], ['FR', 'France'], ['DE', 'Germany'], ['IT', 'Italy'], ['TR', 'Turkey'], ['CN', 'China'],
  ['CA', 'Canada'], ['AU', 'Australia'], ['BR', 'Brazil'], ['MX', 'Mexico'],
] as const;

export const SORTS = [
  ['popular', 'Most popular'], ['rating', 'Highest rated'], ['newest', 'Newest first'],
] as const;

export type FilterKey = 'genre' | 'year' | 'service' | 'country' | 'sort';
export type Filters = Partial<Record<FilterKey, string>>;

/** The last ten years one by one, then whole decades. */
export function yearOptions(now = new Date()): [value: string, label: string][] {
  const current = now.getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => String(current - i));
  const firstDecade = Math.floor((current - 1) / 10) * 10;
  const decades = [];
  for (let decade = firstDecade; decade >= 1950; decade -= 10) decades.push(`${decade}s`);
  return [...years, ...decades].map((value) => [value, value]);
}

/** Reads filters from the address, leaving out anything unknown. */
export function readFilters(search: URLSearchParams): Filters {
  const filters: Filters = {};
  const take = (key: FilterKey, valid: (value: string) => boolean) => {
    const value = search.get(key);
    if (value && valid(value)) filters[key] = value;
  };
  take('genre', (value) => /^\d+$/.test(value));
  take('year', (value) => /^(19|20)\d\d$/.test(value) || /^(19|20)\d0s$/.test(value));
  take('service', (value) => !!getService(value));
  take('country', (value) => COUNTRIES.some(([code]) => code === value));
  take('sort', (value) => value !== 'popular' && SORTS.some(([id]) => id === value));
  return filters;
}

const isoDate = (date: Date) => date.toLocaleDateString('en-CA');

/** Turns filters into TMDB /discover parameters, on top of what the page itself is about. */
export function toDiscoverParams(type: MediaType, filters: Filters, base: DiscoverParams = {}, now = new Date()): DiscoverParams {
  const date = type === 'movie' ? 'primary_release_date' : 'first_air_date';
  const params: DiscoverParams = { ...base };
  const service = getService(filters.service);
  if (service) Object.assign(params, serviceParams(service));
  // A comma means "and": anime that is also comedy.
  if (filters.genre) params.with_genres = [base.with_genres, filters.genre].filter(Boolean).join(',');
  if (filters.country) params.with_origin_country = filters.country;
  if (filters.year) {
    const start = parseInt(filters.year, 10);
    const end = filters.year.endsWith('s') ? start + 9 : start;
    params[`${date}.gte`] = `${start}-01-01`;
    params[`${date}.lte`] = `${end}-12-31`;
  }
  if (filters.sort === 'rating') {
    params.sort_by = 'vote_average.desc';
    params['vote_count.gte'] = MIN_VOTES_FOR_RATING;
  } else if (filters.sort === 'newest') {
    const today = isoDate(now);
    const limit = params[`${date}.lte`];
    params.sort_by = `${date}.desc`;
    params['vote_count.gte'] = MIN_VOTES_FOR_NEWEST;
    params[`${date}.lte`] = limit && String(limit) < today ? limit : today;
  }
  return params;
}

export const genreOptions = (genres: Genre[], hidden?: number): [string, string][] =>
  genres.filter((genre) => genre.id !== hidden).map((genre) => [String(genre.id), genre.name]);
