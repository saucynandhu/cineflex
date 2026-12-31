import { MediaType } from '../lib/media';
import { progressKey, useProgressStore } from '../store/useProgressStore';
import { useToastStore } from '../store/useToastStore';
import { useUserListsStore } from '../store/useUserListsStore';

/** Moves a title from Continue Watching to Watch Again by hand, for players that report no position. */
export function useMarkWatched() {
  const showToast = useToastStore((state) => state.show);

  return (tmdbId: number, type: MediaType, title: string) => {
    const { continueWatching, finished, finishTitle } = useUserListsStore.getState();
    const { progress, clear, replace } = useProgressStore.getState();
    const item = continueWatching.find((entry) => entry.type === type && Number(entry.tmdbId) === tmdbId);
    if (!item) return;
    finishTitle(tmdbId, type);
    clear(progressKey(type, tmdbId, item.season, item.episode));
    showToast(`Moved ${title} to Watch Again`, () => {
      useUserListsStore.setState({ continueWatching, finished });
      replace(progress);
    });
  };
}
