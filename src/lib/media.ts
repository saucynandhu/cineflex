import { MediaBase, MediaCardItem, MediaDetails, PersonDetails, StoredMediaItem, Video } from '../types/tmdb';

export type MediaType = 'movie' | 'tv';

/** Does this item come from the saved lists (camelCase fields) rather than TMDB? */
export function isStoredItem(item: MediaCardItem): item is StoredMediaItem {
  return 'tmdbId' in item && 'posterPath' in item;
}

export function getMediaType(item: MediaCardItem, fallback?: MediaType): MediaType {
  if (isStoredItem(item)) return item.type;
  return item.media_type || fallback || (item.first_air_date ? 'tv' : 'movie');
}

export function getTitle(item: MediaCardItem): string {
  return item.title || item.name || '';
}

export function getYear(item: MediaCardItem): string {
  if (isStoredItem(item)) return item.year;
  return (item.release_date || item.first_air_date || '').split('-')[0];
}

export function getDetailPath(type: MediaType, id: number | string): string {
  return `/${type}/${id}`;
}

export function getWatchPath(type: MediaType, id: number | string, season = 1, episode = 1): string {
  return type === 'tv' ? `/watch/tv/${id}/${season}/${episode}` : `/watch/movie/${id}`;
}

/** Shape a TMDB or already-saved item for the watch-later list. */
export function toListItem(item: MediaCardItem, type: MediaType) {
  const id = Number(isStoredItem(item) ? item.tmdbId : item.id);
  return {
    id,
    tmdbId: id,
    type,
    title: getTitle(item),
    posterPath: isStoredItem(item) ? item.posterPath : item.poster_path,
    backdropPath: isStoredItem(item) ? item.backdropPath : item.backdrop_path,
    year: getYear(item),
    addedAt: Date.now(),
  };
}

export function dedupeMedia(items: MediaBase[]): MediaBase[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${getMediaType(item)}-${item.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** US age rating, such as "PG-13" or "TV-MA". Empty when there is none. */
export function getAgeRating(details: MediaDetails): string {
  const show = details.content_ratings?.results.find((entry) => entry.iso_3166_1 === 'US')?.rating;
  const movie = details.release_dates?.results.find((entry) => entry.iso_3166_1 === 'US')
    ?.release_dates.find((release) => release.certification)?.certification;
  return show || movie || '';
}

const VIDEO_ORDER = ['Trailer', 'Teaser', 'Clip', 'Featurette', 'Behind the Scenes', 'Bloopers'];

/** Playable extras: trailers first, official ones before the rest. */
export function getVideos(details: MediaDetails): Video[] {
  const rank = (video: Video) => VIDEO_ORDER.indexOf(video.type) * 2 + (video.official ? 0 : 1);
  return (details.videos?.results || [])
    .filter((video) => video.site === 'YouTube' && VIDEO_ORDER.includes(video.type))
    .sort((a, b) => rank(a) - rank(b));
}

export const getTrailer = (details: MediaDetails) => getVideos(details).find((video) => video.type === 'Trailer');

/** Talk shows and news, where people appear as themselves. */
const GUEST_GENRES = [10763, 10767];

/** What someone acted in, directed or created, best known first. */
export function getFilmography(person: PersonDetails): MediaBase[] {
  const made = (person.combined_credits?.crew || []).filter((credit) => credit.job === 'Director' || credit.job === 'Creator');
  const acted = person.combined_credits?.cast || [];
  const credits = person.known_for_department === 'Acting' ? [...acted, ...made] : [...made, ...acted];
  return dedupeMedia(credits.filter((credit) =>
    (credit.poster_path || credit.backdrop_path) && !credit.genre_ids?.some((genre) => GUEST_GENRES.includes(genre))
  )).sort((a, b) => b.vote_count - a.vote_count);
}
