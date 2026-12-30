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
const TITLE_SOURCES_KEY = 'cineflex-title-sources';
const MAX_TITLE_SOURCES = 400;

const validSource = (id: unknown): SourceId | undefined => SOURCES.find((source) => source.id === id)?.id;

/** Most specific first: a season, then its show. Movies have a single key. */
function titleKeys(type: 'movie' | 'tv', id: string | number, season: number): string[] {
  return type === 'tv' ? [`tv-${id}-${season}`, `tv-${id}`] : [`movie-${id}`];
}

function readTitleSources(): Record<string, unknown> {
  const parsed = JSON.parse(localStorage.getItem(TITLE_SOURCES_KEY) || '{}');
  return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? parsed : {};
}

/** The source last used for this season or movie, then for the show, then the last one picked anywhere. */
export function loadSource(type: 'movie' | 'tv', id: string | number, season = 1): SourceId {
  try {
    const saved = readTitleSources();
    for (const key of titleKeys(type, id, season)) {
      const source = validSource(saved[key]);
      if (source) return source;
    }
  } catch {
    // Unreadable; use the general choice below.
  }
  try {
    return validSource(localStorage.getItem(SOURCE_KEY)) ?? SOURCES[0].id;
  } catch {
    return SOURCES[0].id;
  }
}

/** Remember the source playing this title. */
export function rememberTitleSource(source: SourceId, type: 'movie' | 'tv', id: string | number, season = 1): void {
  try {
    let saved: Record<string, unknown> = {};
    try { saved = readTitleSources(); } catch { /* Damaged; start again. */ }
    for (const key of titleKeys(type, id, season)) {
      // Removed first so the newest entries stay at the end when trimming.
      delete saved[key];
      saved[key] = source;
    }
    localStorage.setItem(TITLE_SOURCES_KEY, JSON.stringify(Object.fromEntries(Object.entries(saved).slice(-MAX_TITLE_SOURCES))));
  } catch {
    // Storage is blocked; the choice just won't be remembered.
  }
}

/** Remember a source the user picked, as the starting point for titles they haven't played. */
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
