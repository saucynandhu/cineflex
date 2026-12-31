import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, History } from 'lucide-react';
import BackupControls from '../components/BackupControls';
import MediaCard from '../components/MediaCard';
import { GRID_CLASS } from '../components/MediaGrid';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useUserLists } from '../hooks/useUserLists';
import { useToastStore } from '../store/useToastStore';
import { useUserListsStore } from '../store/useUserListsStore';

export default function MyList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const showHistory = searchParams.get('tab') === 'history';
  const { watchLater, watched, finished, removeFromWatched, removeFromFinished } = useUserLists();
  const showToast = useToastStore((state) => state.show);
  useDocumentTitle(showHistory ? 'Watch history' : 'My List');

  // History is stored per episode; show each series once, at its latest episode.
  const history = useMemo(() => {
    const seen = new Set<string>();
    return watched.filter((item) => {
      const key = `${item.type}-${item.tmdbId}`;
      return seen.has(key) ? false : seen.add(key);
    });
  }, [watched]);

  const removeWithUndo = (message: string, remove: () => void) => {
    const before = { watched, finished };
    remove();
    showToast(message, () => useUserListsStore.setState(before));
  };

  const items = showHistory ? history : watchLater;
  const EmptyIcon = showHistory ? History : Bookmark;

  return (
    <div className="min-h-screen px-4 pb-20 pt-24 md:px-12 md:pt-28">
      <h1 className="text-3xl font-black tracking-tight md:text-5xl">My List</h1>

      <div className="mb-8 mt-6 flex items-start justify-between gap-4 border-b border-white/15">
        <div role="tablist" className="flex gap-6 md:gap-8">
          <button type="button" role="tab" className="tab -mb-px" aria-selected={!showHistory} onClick={() => setSearchParams({}, { replace: true })}>
            Saved
          </button>
          <button type="button" role="tab" className="tab -mb-px" aria-selected={showHistory} onClick={() => setSearchParams({ tab: 'history' }, { replace: true })}>
            Watch history
          </button>
        </div>
        {showHistory && history.length > 0 && (
          <button
            type="button"
            className="pb-3 text-sm font-semibold text-white/60 transition-colors hover:text-white"
            onClick={() => removeWithUndo('Watch history cleared', () => useUserListsStore.setState({ watched: [], finished: [] }))}
          >
            Clear history
          </button>
        )}
      </div>

      {items.length > 0 ? (
        <div className={GRID_CLASS}>
          {items.map((item) => (
            <MediaCard
              key={`${item.type}-${item.tmdbId}`}
              item={item}
              listType={showHistory ? 'watched' : 'watch_later'}
              onRemove={showHistory
                ? (id, type) => removeWithUndo(`Removed ${item.title} from history`, () => {
                  removeFromWatched(id, type);
                  removeFromFinished(id, type);
                })
                : undefined}
              fluid
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center py-20 text-center">
          <EmptyIcon size={40} className="text-white/40" aria-hidden />
          <p className="mt-5 text-lg font-semibold">{showHistory ? 'Nothing watched yet' : 'Your list is empty'}</p>
          <p className="mt-2 max-w-sm text-sm text-white/60">
            {showHistory
              ? 'Titles you play show up here, on this device only.'
              : 'Press + on any title to save it here for later.'}
          </p>
          <Link to="/" className="btn btn-primary mt-7">Browse titles</Link>
        </div>
      )}

      <BackupControls />
    </div>
  );
}
