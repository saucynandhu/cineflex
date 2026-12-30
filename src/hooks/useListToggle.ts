import { useUserLists } from './useUserLists';
import { useToastStore } from '../store/useToastStore';
import { MediaType, toListItem } from '../lib/media';
import { MediaCardItem } from '../types/tmdb';

/** Add to / remove from My List, confirming with a toast that can undo a removal. */
export function useListToggle(item: MediaCardItem, type: MediaType) {
  const { isInWatchLater, toggleWatchLater } = useUserLists();
  const showToast = useToastStore((state) => state.show);
  const listItem = toListItem(item, type);
  const inList = isInWatchLater(listItem.id, type);

  const toggle = () => {
    toggleWatchLater(listItem);
    if (inList) {
      showToast(`Removed ${listItem.title} from My List`, () => toggleWatchLater(listItem));
    } else {
      showToast(`Added ${listItem.title} to My List`);
    }
  };

  return { inList, toggle };
}
