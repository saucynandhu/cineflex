import { useEffect, useMemo, useState } from 'react';
import { getShowStatus } from '../lib/tmdb';
import { ShowStatus, toNewEpisode } from '../lib/personal';
import { ListItem } from '../store/useUserListsStore';
import { StoredMediaItem } from '../types/tmdb';
import { useUserLists } from './useUserLists';

/** Each show costs a request, so only the most recent ones are checked. */
const MAX_SHOWS = 20;

/** Fresh, unwatched episodes of shows in My List, Continue Watching or already caught up on. */
export function useNewEpisodes(): StoredMediaItem[] {
  const { watchLater, continueWatching, watched, finished } = useUserLists();
  const [statuses, setStatuses] = useState<Record<number, ShowStatus>>({});

  const shows = useMemo(() => {
    const byId = new Map<number, ListItem>();
    for (const item of [...continueWatching, ...watchLater, ...finished]) {
      if (item.type === 'tv' && !byId.has(Number(item.tmdbId))) byId.set(Number(item.tmdbId), item);
    }
    return [...byId.values()].slice(0, MAX_SHOWS);
  }, [continueWatching, watchLater, finished]);

  const ids = shows.map((show) => show.tmdbId).join(',');
  useEffect(() => {
    if (!ids) return;
    let active = true;
    // A show that fails to load is simply left out of the row.
    Promise.all(ids.split(',').map((id) =>
      getShowStatus(id).then((status) => [Number(id), status] as const).catch(() => null)
    )).then((results) => {
      if (active) setStatuses(Object.fromEntries(results.filter((result) => result !== null)));
    });
    return () => { active = false; };
  }, [ids]);

  return useMemo(() => shows
    .map((show) => statuses[Number(show.tmdbId)] && toNewEpisode(show, statuses[Number(show.tmdbId)], watched, finished))
    .filter((item): item is StoredMediaItem => !!item)
    .sort((a, b) => (b.watchedAt || 0) - (a.watchedAt || 0)), [shows, statuses, watched, finished]);
}
