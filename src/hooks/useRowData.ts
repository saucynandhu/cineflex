import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { useSeen } from './useSeen';

/** Loads a row's contents once it comes near the screen. */
export function useRowData<T>(ref: RefObject<Element | null>, fetchFn?: () => Promise<T>) {
  const fetchRef = useRef(fetchFn);
  fetchRef.current = fetchFn;
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const seen = useSeen(ref, '400px');

  const load = useCallback(async () => {
    if (!fetchRef.current) return;
    setFailed(false);
    try {
      setData(await fetchRef.current());
    } catch (err) {
      console.error('Failed to load a row:', err);
      setFailed(true);
    }
  }, []);

  useEffect(() => { if (seen) load(); }, [seen, load]);
  return { data, failed, retry: load };
}
