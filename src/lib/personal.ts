import { getMediaType, MediaType } from './media';
import { isUpcoming, parseDate } from './utils';
import { isFinished, progressKey, ProgressMap } from '../store/useProgressStore';
import { ContinueWatchingItem, ListItem, WatchedItem } from '../store/useUserListsStore';
import { MediaBase, StoredMediaItem } from '../types/tmdb';

const NEW_EPISODE_DAYS = 14;
const ABANDONED_DAYS = 30;
const MOSTLY_WATCHED_FRACTION = 0.75;

export interface ShowStatus {
  last_episode_to_air?: {
    air_date: string | null;
    season_number: number;
    episode_number: number;
    name: string;
  } | null;
}

const mediaKey = (type: MediaType, id: number) => `${type}-${id}`;

/** The most recently watched titles, counting each series once. */
export function recentTitles(watched: WatchedItem[], count: number): WatchedItem[] {
  const seen = new Set<string>();
  const titles: WatchedItem[] = [];
  for (const item of watched) {
    const key = mediaKey(item.type, Number(item.tmdbId));
    if (seen.has(key)) continue;
    seen.add(key);
    titles.push(item);
    if (titles.length === count) break;
  }
  return titles;
}

export function withoutWatched(items: MediaBase[], watched: WatchedItem[], fallbackType: MediaType): MediaBase[] {
  const seen = new Set(watched.map((item) => mediaKey(item.type, Number(item.tmdbId))));
  return items.filter((item) => !seen.has(mediaKey(getMediaType(item, fallbackType), item.id)));
}

/**
 * Movies left in Continue Watching that are as good as watched: at the credits, or at least 75% in
 * and untouched for a month. Series stay, since removing one would lose the viewer's place in it.
 */
export function moviesToRetire(continueWatching: ContinueWatchingItem[], progress: ProgressMap, now = Date.now()) {
  return continueWatching.flatMap((item) => {
    const position = item.type === 'movie' && progress[progressKey('movie', item.tmdbId)];
    if (!position) return [];
    const { time, duration, updatedAt } = position;
    const lastWatched = Math.max(item.watchedAt || 0, updatedAt);
    const abandoned = time / duration >= MOSTLY_WATCHED_FRACTION && now - lastWatched >= ABANDONED_DAYS * 86_400_000;
    return abandoned || isFinished('movie', time, duration) ? [{ tmdbId: Number(item.tmdbId), lastWatched }] : [];
  });
}

/** Finished titles, leaving out any being watched again right now. */
export function watchAgain(finished: WatchedItem[], continueWatching: ListItem[], count: number): WatchedItem[] {
  const current = new Set(continueWatching.map((item) => mediaKey(item.type, Number(item.tmdbId))));
  return finished.filter((item) => !current.has(mediaKey(item.type, Number(item.tmdbId)))).slice(0, count);
}

/** The show's latest episode as a card, if it aired in the last two weeks and hasn't been watched. */
export function toNewEpisode(show: ListItem, status: ShowStatus, watched: WatchedItem[], finished: WatchedItem[] = [], now = Date.now()): StoredMediaItem | null {
  const latest = status.last_episode_to_air;
  const aired = parseDate(latest?.air_date);
  if (!latest || !aired || latest.season_number < 1 || isUpcoming(latest.air_date)) return null;
  if (now - aired.getTime() > NEW_EPISODE_DAYS * 86_400_000) return null;
  const seen = watched.some((item) => item.type === 'tv' && Number(item.tmdbId) === Number(show.tmdbId)
    && Number(item.season) === latest.season_number && Number(item.episode) === latest.episode_number);
  // Finished after this episode was out, so it's been watched even if history doesn't list it.
  // Only the date is known, so the day it aired doesn't count.
  const done = finished.some((item) => item.type === 'tv' && Number(item.tmdbId) === Number(show.tmdbId)
    && item.watchedAt >= aired.getTime() + 86_400_000);
  if (seen || done) return null;
  return {
    ...show,
    season: latest.season_number,
    episode: latest.episode_number,
    episodeName: latest.name,
    watchedAt: aired.getTime(),
  };
}
