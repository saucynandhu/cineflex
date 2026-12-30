import { useCallback, useEffect, useState } from 'react';
import { getEpisodes } from '../lib/tmdb';
import { Episode } from '../types/tmdb';

/** Episodes of one season. `episodes` is null while loading or after a failure. */
export function useSeasonEpisodes(tvId: string | undefined, season: number | null) {
  const [result, setResult] = useState<{ key: string; episodes: Episode[] | null; failed: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${tvId}-${season}`;

  useEffect(() => {
    if (!tvId || season === null) return;
    let active = true;
    setResult(null);
    getEpisodes(tvId, season)
      .then((episodes) => { if (active) setResult({ key, episodes, failed: false }); })
      .catch((err) => {
        console.error('Failed to load episodes:', err);
        if (active) setResult({ key, episodes: null, failed: true });
      });
    return () => { active = false; };
  }, [tvId, season, key, attempt]);

  // Ignore a result left over from the previous season.
  const current = result?.key === key ? result : null;
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { episodes: current?.episodes ?? null, failed: current?.failed ?? false, retry };
}
