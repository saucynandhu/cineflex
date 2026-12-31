import { ProgressMap, trimProgress } from '../store/useProgressStore';
import {
  ContinueWatchingItem, ListItem, MAX_CONTINUE_WATCHING, MAX_WATCH_LATER, MAX_WATCHED, WatchedItem,
} from '../store/useUserListsStore';

export interface BackupData {
  watchLater: ListItem[];
  continueWatching: ContinueWatchingItem[];
  watched: WatchedItem[];
  finished: WatchedItem[];
  progress: ProgressMap;
}

type Raw = Record<string, unknown>;

export function serializeBackup(data: BackupData): string {
  return JSON.stringify({ app: 'cineflex', version: 1, exportedAt: new Date().toISOString(), ...data }, null, 2);
}

const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown) => (typeof value === 'string' ? value : undefined);
const positive = (value: unknown) => (Number.isFinite(value) && (value as number) > 0 ? (value as number) : undefined);

/** Copies only known fields, so a damaged or edited file can't put odd values in the lists. */
function readItem(raw: unknown): WatchedItem | null {
  if (!isObject(raw)) return null;
  const tmdbId = positive(Number(raw.tmdbId));
  const title = text(raw.title);
  if (!tmdbId || !title || (raw.type !== 'movie' && raw.type !== 'tv')) return null;
  const item: ContinueWatchingItem = {
    id: tmdbId,
    tmdbId,
    type: raw.type,
    title,
    posterPath: text(raw.posterPath) ?? '',
    backdropPath: text(raw.backdropPath),
    imdbId: text(raw.imdbId),
    year: text(raw.year) ?? '',
    addedAt: positive(raw.addedAt) ?? 0,
    watchedAt: positive(raw.watchedAt) ?? 0,
    season: positive(raw.season),
    episode: positive(raw.episode),
    episodeName: text(raw.episodeName),
  };
  return item;
}

const readList = (raw: unknown) => (Array.isArray(raw) ? raw.map(readItem).filter((item) => item !== null) : []);

/** Returns null when the text isn't a Cineflex backup. */
export function parseBackup(json: string): BackupData | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isObject(raw) || raw.app !== 'cineflex' || !Array.isArray(raw.watchLater)) return null;

  const progress: ProgressMap = {};
  for (const [key, value] of Object.entries(isObject(raw.progress) ? raw.progress : {})) {
    if (!/^(movie-\d+|tv-\d+-\d+-\d+)$/.test(key) || !isObject(value)) continue;
    const time = positive(value.time);
    const duration = positive(value.duration);
    if (time && duration && time < duration) progress[key] = { time, duration, updatedAt: positive(value.updatedAt) ?? 0 };
  }

  return {
    // Saved titles have no watch details.
    watchLater: readList(raw.watchLater).map(({ watchedAt: _w, season: _s, episode: _e, ...item }) => item),
    continueWatching: readList(raw.continueWatching),
    watched: readList(raw.watched),
    // Missing from backups made before 2.7.0.
    finished: readList(raw.finished),
    progress,
  };
}

function mergeList<T extends ListItem>(current: T[], incoming: T[], keyOf: (item: T) => string, timeOf: (item: T) => number, max: number): T[] {
  const merged = new Map<string, T>();
  for (const item of [...current, ...incoming]) {
    const existing = merged.get(keyOf(item));
    if (!existing || timeOf(item) > timeOf(existing)) merged.set(keyOf(item), item);
  }
  return [...merged.values()].sort((a, b) => timeOf(b) - timeOf(a)).slice(0, max);
}

/** Adds a backup to what's already here. Nothing is removed; the newer copy of a title wins. */
export function mergeBackup(current: BackupData, incoming: BackupData): BackupData {
  const title = (item: ListItem) => `${item.type}-${item.tmdbId}`;
  const watchedAt = (item: { watchedAt: number }) => item.watchedAt || 0;

  const progress = { ...current.progress };
  for (const [key, value] of Object.entries(incoming.progress)) {
    if (!progress[key] || value.updatedAt > progress[key].updatedAt) progress[key] = value;
  }

  const finished = mergeList<WatchedItem>(current.finished, incoming.finished, title, watchedAt, MAX_WATCHED);
  const finishedAt = new Map(finished.map((item) => [title(item), watchedAt(item)]));

  return {
    watchLater: mergeList<ListItem>(current.watchLater, incoming.watchLater, title, (item) => item.addedAt || 0, MAX_WATCH_LATER),
    continueWatching: mergeList<ContinueWatchingItem>(current.continueWatching, incoming.continueWatching, title, watchedAt, MAX_CONTINUE_WATCHING)
      // Finished on one device after being started on the other.
      .filter((item) => watchedAt(item) > (finishedAt.get(title(item)) ?? -1)),
    finished,
    watched: mergeList<WatchedItem>(current.watched, incoming.watched, (item) => `${title(item)}-${item.season ?? ''}-${item.episode ?? ''}`, watchedAt, MAX_WATCHED),
    progress: trimProgress(progress),
  };
}
