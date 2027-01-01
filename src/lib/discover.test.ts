import { describe, expect, it } from 'vitest';
import { ANIME_PARAMS, readFilters, toDiscoverParams, yearOptions } from './discover';

const now = new Date(2027, 0, 15);

describe('readFilters', () => {
  it('keeps known values and drops the rest', () => {
    expect(readFilters(new URLSearchParams('genre=28&year=2010s&service=netflix&country=KR&sort=rating')))
      .toEqual({ genre: '28', year: '2010s', service: 'netflix', country: 'KR', sort: 'rating' });
    expect(readFilters(new URLSearchParams('genre=x&year=99&service=nope&country=ZZ&sort=popular'))).toEqual({});
  });
});

describe('toDiscoverParams', () => {
  it('covers a year or a whole decade', () => {
    expect(toDiscoverParams('movie', { year: '2024' })).toMatchObject({ 'primary_release_date.gte': '2024-01-01', 'primary_release_date.lte': '2024-12-31' });
    expect(toDiscoverParams('tv', { year: '1990s' })).toMatchObject({ 'first_air_date.gte': '1990-01-01', 'first_air_date.lte': '1999-12-31' });
  });

  it('adds a genre to the one the page is about', () => {
    expect(toDiscoverParams('tv', { genre: '35' }, ANIME_PARAMS)).toMatchObject({ with_genres: '16,35', with_original_language: 'ja' });
    expect(toDiscoverParams('tv', { genre: '35' }).with_genres).toBe('35');
  });

  it('never lists unreleased titles as the newest', () => {
    expect(toDiscoverParams('movie', { sort: 'newest' }, {}, now)['primary_release_date.lte']).toBe('2027-01-15');
    expect(toDiscoverParams('movie', { sort: 'newest', year: '2027' }, {}, now)['primary_release_date.lte']).toBe('2027-01-15');
    expect(toDiscoverParams('movie', { sort: 'newest', year: '2020' }, {}, now)['primary_release_date.lte']).toBe('2020-12-31');
  });

  it('asks for a minimum of votes when sorting by rating', () => {
    expect(toDiscoverParams('tv', { sort: 'rating' })['vote_count.gte']).toBeGreaterThan(100);
  });
});

it('offers ten years, then decades', () => {
  const values = yearOptions(now).map(([value]) => value);
  expect(values.slice(0, 2)).toEqual(['2027', '2026']);
  expect(values.slice(9, 12)).toEqual(['2018', '2020s', '2010s']);
  expect(values.at(-1)).toBe('1950s');
});
