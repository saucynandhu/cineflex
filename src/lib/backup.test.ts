import { describe, expect, it } from 'vitest';
import { BackupData, mergeBackup, parseBackup, serializeBackup } from './backup';

const movie = (id: number, addedAt: number) => ({ id, tmdbId: id, type: 'movie' as const, title: `Movie ${id}`, posterPath: '/p.jpg', year: '2010', addedAt });
const data: BackupData = {
  watchLater: [movie(1, 10)],
  continueWatching: [{ ...movie(2, 5), watchedAt: 50 }],
  watched: [{ ...movie(3, 5), type: 'tv', season: 1, episode: 2, watchedAt: 60 }],
  finished: [{ ...movie(5, 5), watchedAt: 40 }],
  progress: { 'movie-2': { time: 100, duration: 1000, updatedAt: 50 } },
};

describe('backup', () => {
  it('restores what was saved', () => {
    expect(parseBackup(serializeBackup(data))).toEqual(data);
  });

  it('rejects files that are not backups', () => {
    expect(parseBackup('not json')).toBeNull();
    expect(parseBackup('[]')).toBeNull();
    expect(parseBackup('{"watchLater":[]}')).toBeNull();
  });

  it('skips damaged entries', () => {
    const parsed = parseBackup(JSON.stringify({
      app: 'cineflex',
      watchLater: [movie(1, 10), null, { title: 'No id' }, { ...movie(4, 1), type: 'song' }],
      progress: { 'movie-1': { time: 5000, duration: 10 }, junk: { time: 1, duration: 2 } },
    }));
    expect(parsed?.watchLater).toEqual([movie(1, 10)]);
    expect(parsed?.progress).toEqual({});
  });

  it('merges without losing titles, and the newer copy wins', () => {
    const merged = mergeBackup(data, {
      watchLater: [movie(9, 99), movie(1, 1)],
      continueWatching: [{ ...movie(2, 5), watchedAt: 80 }],
      watched: [{ ...movie(3, 5), type: 'tv', season: 1, episode: 3, watchedAt: 70 }],
      finished: [],
      progress: { 'movie-2': { time: 1, duration: 1000, updatedAt: 1 } },
    });
    expect(merged.watchLater.map((item) => item.tmdbId)).toEqual([9, 1]);
    expect(merged.watchLater[1].addedAt).toBe(10);
    expect(merged.continueWatching[0].watchedAt).toBe(80);
    expect(merged.watched.map((item) => item.episode)).toEqual([3, 2]);
    expect(merged.progress['movie-2'].time).toBe(100);
  });

  it('drops a title from Continue Watching when the other device finished it later', () => {
    const merged = mergeBackup(data, { ...data, continueWatching: [], finished: [{ ...movie(2, 5), watchedAt: 90 }] });
    expect(merged.continueWatching).toEqual([]);
    expect(merged.finished.map((item) => item.tmdbId)).toEqual([2, 5]);
  });

  it('reads backups made before finished titles existed', () => {
    const { finished: _f, ...old } = data;
    expect(parseBackup(serializeBackup(old as BackupData))?.finished).toEqual([]);
  });
});
