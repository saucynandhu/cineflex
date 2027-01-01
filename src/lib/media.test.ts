import { describe, expect, it } from 'vitest';
import { getAgeRating, getFilmography, getTrailer, getVideos } from './media';
import { MediaDetails, PersonDetails } from '../types/tmdb';

const details = (extra: object) => extra as MediaDetails;
const video = (name: string, type: string, official = true, site = 'YouTube') => ({ id: name, key: name, name, type, official, site, size: 1080 });

describe('getAgeRating', () => {
  it('reads the US rating of movies and series', () => {
    expect(getAgeRating(details({
      release_dates: { results: [
        { iso_3166_1: 'GB', release_dates: [{ certification: '15' }] },
        { iso_3166_1: 'US', release_dates: [{ certification: '' }, { certification: 'PG-13' }] },
      ] },
    }))).toBe('PG-13');
    expect(getAgeRating(details({ content_ratings: { results: [{ iso_3166_1: 'US', rating: 'TV-MA' }] } }))).toBe('TV-MA');
    expect(getAgeRating(details({}))).toBe('');
  });
});

describe('getVideos', () => {
  const data = details({ videos: { results: [
    video('clip', 'Clip'), video('fan', 'Trailer', false), video('main', 'Trailer'), video('other', 'Trailer', true, 'Vimeo'), video('odd', 'Recap'),
  ] } });

  it('puts official trailers first and drops what cannot be played', () => {
    expect(getVideos(data).map((item) => item.key)).toEqual(['main', 'fan', 'clip']);
    expect(getTrailer(data)?.key).toBe('main');
  });
});

it('lists a filmography once per title, best known first, without talk shows', () => {
  const credit = (id: number, votes: number, extra = {}) => ({ id, media_type: 'movie', vote_count: votes, poster_path: '/p.jpg', genre_ids: [], ...extra });
  const person = {
    known_for_department: 'Acting',
    combined_credits: {
      cast: [credit(1, 10), credit(2, 500), credit(3, 900, { media_type: 'tv', genre_ids: [10767] }), credit(5, 5, { poster_path: null })],
      crew: [credit(2, 500, { job: 'Director' }), credit(4, 50, { job: 'Director' }), credit(6, 999, { job: 'Producer' })],
    },
  } as unknown as PersonDetails;
  expect(getFilmography(person).map((item) => item.id)).toEqual([2, 4, 1]);
});
