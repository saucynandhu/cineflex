export type SourceId = 'vidfast' | 'vidsrc_me' | 'superembed';

export interface Source {
  id: SourceId;
  name: string;
}

// The first one is the default. VidFast is the only one that reports how far you got.
export const SOURCES: Source[] = [
  { id: 'vidfast', name: 'VidFast' },
  { id: 'vidsrc_me', name: 'VidSrc.me' },
  { id: 'superembed', name: 'SuperEmbed' },
];

const SOURCE_KEY = 'cineflex-source';

/** The source the user last picked, or the default one. */
export function loadPreferredSource(): SourceId {
  try {
    const saved = localStorage.getItem(SOURCE_KEY);
    return SOURCES.find((source) => source.id === saved)?.id ?? SOURCES[0].id;
  } catch {
    return SOURCES[0].id;
  }
}

export function savePreferredSource(id: SourceId): void {
  try {
    localStorage.setItem(SOURCE_KEY, id);
  } catch {
    // Storage is blocked; the choice just won't be remembered.
  }
}

/**
 * These addresses redirect to wherever each provider currently lives, so they
 * keep working when a provider moves.
 */
export const getEmbedUrl = (
  sourceId: SourceId,
  type: 'movie' | 'tv',
  tmdbId: string | number,
  season: string | number = 1,
  episode: string | number = 1,
  /** Seconds to start at. Only VidFast supports this. */
  startAt = 0
): string => {
  const isTv = type === 'tv';
  switch (sourceId) {
    case 'vidfast': {
      const path = isTv ? `tv/${tmdbId}/${season}/${episode}` : `movie/${tmdbId}`;
      return `https://vidfast.pro/${path}?autoPlay=true${startAt > 0 ? `&startAt=${Math.floor(startAt)}` : ''}`;
    }
    case 'vidsrc_me':
      return `https://vidsrc.me/embed/${isTv ? `tv/${tmdbId}/${season}/${episode}` : `movie/${tmdbId}`}`;
    case 'superembed':
      return `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1${isTv ? `&s=${season}&e=${episode}` : ''}`;
  }
};
