import { useCallback, useEffect, useRef, useState } from 'react';
import { PagedMedia } from '../lib/tmdb';
import { dedupeMedia } from '../lib/media';
import { MediaBase } from '../types/tmdb';

type Status = 'idle' | 'loading' | 'ready' | 'error';

/** TMDB refuses pages above 500. */
const MAX_PAGE = 500;

/**
 * Loads a paged TMDB list. Starts over whenever `fetchPage` changes, so callers
 * must memoise it; pass null when there is nothing to load.
 */
export function usePagedMedia(fetchPage: ((page: number) => Promise<PagedMedia>) | null) {
  const [items, setItems] = useState<MediaBase[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState<Status>(fetchPage ? 'loading' : 'idle');
  const [moreStatus, setMoreStatus] = useState<Status>('idle');
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestRef.current;
    setMoreStatus('idle');
    if (!fetchPage) {
      setItems([]);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    try {
      const data = await fetchPage(1);
      if (request !== requestRef.current) return;
      setItems(dedupeMedia(data.results));
      setPage(1);
      setTotalPages(Math.min(data.total_pages, MAX_PAGE));
      setStatus('ready');
    } catch (err) {
      if (request !== requestRef.current) return;
      console.error('Failed to load titles:', err);
      setItems([]);
      setStatus('error');
    }
  }, [fetchPage]);

  useEffect(() => {
    load();
    return () => { requestRef.current += 1; };
  }, [load]);

  const loadMore = useCallback(async () => {
    if (!fetchPage) return;
    const request = ++requestRef.current;
    setMoreStatus('loading');
    try {
      const data = await fetchPage(page + 1);
      if (request !== requestRef.current) return;
      setItems((prev) => dedupeMedia([...prev, ...data.results]));
      setPage(page + 1);
      setMoreStatus('idle');
    } catch (err) {
      if (request !== requestRef.current) return;
      console.error('Failed to load more titles:', err);
      setMoreStatus('error');
    }
  }, [fetchPage, page]);

  return { items, status, moreStatus, hasMore: status === 'ready' && page < totalPages, retry: load, loadMore };
}
