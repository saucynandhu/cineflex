import { describe, expect, it } from 'vitest';
import { recentTitles, toNewEpisode, withoutWatched } from './personal';
import { MediaBase } from '../types/tmdb';

const show = { id: 7, tmdbId: 7, type: 'tv' as const, title: 'Show', posterPath: '', year: '2020', addedAt: 1 };
const seen = (episode: number) => ({ ...show, season: 2, episode, watchedAt: 1 });
const now = new Date(2026, 4, 20).getTime();
const status = (air_date: string) => ({ last_episode_to_air: { air_date, season_number: 2, episode_number: 5, name: 'Five' } });

describe('toNewEpisode', () => {
  it('returns a recent, unwatched episode', () => {
    expect(toNewEpisode(show, status('2026-05-15'), [seen(4)], now)).toMatchObject({ season: 2, episode: 5, episodeName: 'Five' });
  });

  it('skips old, watched and missing episodes', () => {
    expect(toNewEpisode(show, status('2026-04-01'), [], now)).toBeNull();
    expect(toNewEpisode(show, status('2026-05-15'), [seen(5)], now)).toBeNull();
    expect(toNewEpisode(show, { last_episode_to_air: null }, [], now)).toBeNull();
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
