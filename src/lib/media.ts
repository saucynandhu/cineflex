import { MediaBase, MediaCardItem, StoredMediaItem } from '../types/tmdb';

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
