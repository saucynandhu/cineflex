import { getMediaType, MediaType } from './media';
import { isUpcoming, parseDate } from './utils';
import { ListItem, WatchedItem } from '../store/useUserListsStore';
import { MediaBase, StoredMediaItem } from '../types/tmdb';

const NEW_EPISODE_DAYS = 14;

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

/** The show's latest episode as a card, if it aired in the last two weeks and hasn't been watched. */
export function toNewEpisode(show: ListItem, status: ShowStatus, watched: WatchedItem[], now = Date.now()): StoredMediaItem | null {
  const latest = status.last_episode_to_air;
  const aired = parseDate(latest?.air_date);
  if (!latest || !aired || latest.season_number < 1 || isUpcoming(latest.air_date)) return null;
  if (now - aired.getTime() > NEW_EPISODE_DAYS * 86_400_000) return null;
  const seen = watched.some((item) => item.type === 'tv' && Number(item.tmdbId) === Number(show.tmdbId)
    && Number(item.season) === latest.season_number && Number(item.episode) === latest.episode_number);
  if (seen) return null;
  return {
    ...show,
    season: latest.season_number,
    episode: latest.episode_number,
    episodeName: latest.name,
    watchedAt: aired.getTime(),
  };
}
