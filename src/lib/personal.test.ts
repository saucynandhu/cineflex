import { describe, expect, it } from 'vitest';
import { moviesToRetire, recentTitles, toNewEpisode, watchAgain, withoutWatched } from './personal';
import { getResumeTime, isFinished } from '../store/useProgressStore';
import { MediaBase } from '../types/tmdb';

const show = { id: 7, tmdbId: 7, type: 'tv' as const, title: 'Show', posterPath: '', year: '2020', addedAt: 1 };
const seen = (episode: number) => ({ ...show, season: 2, episode, watchedAt: 1 });
const now = new Date(2026, 4, 20).getTime();
const status = (air_date: string) => ({ last_episode_to_air: { air_date, season_number: 2, episode_number: 5, name: 'Five' } });

describe('toNewEpisode', () => {
  it('skips a show finished after the episode aired, but not before', () => {
    const finishedOn = (day: number) => [{ ...show, watchedAt: new Date(2026, 4, day, 12).getTime() }];
    expect(toNewEpisode(show, status('2026-05-15'), [], finishedOn(18), now)).toBeNull();
    expect(toNewEpisode(show, status('2026-05-15'), [], finishedOn(10), now)).not.toBeNull();
  });

  it('returns a recent, unwatched episode', () => {
    expect(toNewEpisode(show, status('2026-05-15'), [seen(4)], [], now)).toMatchObject({ season: 2, episode: 5, episodeName: 'Five' });
  });

  it('skips old, watched and missing episodes', () => {
    expect(toNewEpisode(show, status('2026-04-01'), [], [], now)).toBeNull();
    expect(toNewEpisode(show, status('2026-05-15'), [seen(5)], [], now)).toBeNull();
    expect(toNewEpisode(show, { last_episode_to_air: null }, [], [], now)).toBeNull();
  });
});

it('counts each series once in recent titles', () => {
  const film = { ...show, id: 8, tmdbId: 8, type: 'movie' as const, watchedAt: 1 };
  expect(recentTitles([seen(2), seen(1), film], 2).map((item) => item.tmdbId)).toEqual([7, 8]);
});

it('hides watched titles without mixing up movie and show ids', () => {
  const items = [{ id: 7, media_type: 'tv' }, { id: 7, media_type: 'movie' }] as MediaBase[];
  expect(withoutWatched(items, [seen(1)], 'movie')).toEqual([items[1]]);
});

it('allows for credits by running time, up to 10 minutes', () => {
  const minutes = (left: number, length: number, type: 'movie' | 'tv' = 'movie') => isFinished(type, (length - left) * 60, length * 60);
  expect([minutes(7, 90), minutes(8, 90)]).toEqual([true, false]);
  expect([minutes(10, 200), minutes(11, 200)]).toEqual([true, false]);
  expect([minutes(2, 45, 'tv'), minutes(3, 45, 'tv')]).toEqual([true, false]);
  expect(isFinished('movie', 0, 0)).toBe(false);
});

it('starts a finished movie over after a day', () => {
  const saved = { time: 93, duration: 100, updatedAt: now };
  expect(getResumeTime('movie', saved, now + 3_600_000)).toBe(93);
  expect(getResumeTime('movie', saved, now + 2 * 86_400_000)).toBeUndefined();
  expect(getResumeTime('movie', { ...saved, time: 50 }, now + 90 * 86_400_000)).toBe(50);
});

it('retires movies at the credits, or mostly watched and left for a month', () => {
  const day = 86_400_000;
  const film = (id: number, daysAgo: number) => ({ ...show, id, tmdbId: id, type: 'movie' as const, watchedAt: now - daysAgo * day });
  const at = (percent: number) => ({ time: percent * 60, duration: 6000, updatedAt: 0 });
  const items = [film(1, 31), film(2, 29), film(3, 31), film(4, 0), film(5, 90), { ...film(6, 90), type: 'tv' as const, season: 1, episode: 1 }];
  const progress = { 'movie-1': at(80), 'movie-2': at(80), 'movie-3': at(70), 'movie-4': at(93), 'tv-6-1-1': at(80) };
  expect(moviesToRetire(items, progress, now)).toEqual([
    { tmdbId: 1, lastWatched: now - 31 * day },
    { tmdbId: 4, lastWatched: now },
  ]);
});

it('leaves titles being watched again out of Watch Again', () => {
  const finished = [seen(1), { ...show, id: 8, tmdbId: 8, watchedAt: 1 }];
  expect(watchAgain(finished, [show], 20).map((item) => item.tmdbId)).toEqual([8]);
});
