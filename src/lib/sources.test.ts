import { beforeEach, describe, expect, it } from 'vitest';
import { getEmbedUrl, loadSource, rememberTitleSource, savePreferredSource, SOURCES } from './sources';

describe('getEmbedUrl', () => {
  it('builds movie and episode addresses for every source', () => {
    expect(getEmbedUrl('vidfast', 'movie', 123)).toBe('https://vidfast.pro/movie/123?autoPlay=true');
    expect(getEmbedUrl('vidfast', 'tv', 123, 2, 10)).toBe('https://vidfast.pro/tv/123/2/10?autoPlay=true');
    expect(getEmbedUrl('vidsrc_me', 'movie', 123)).toBe('https://vidsrc.me/embed/movie/123');
    expect(getEmbedUrl('vidsrc_me', 'tv', 123, 2, 10)).toBe('https://vidsrc.me/embed/tv/123/2/10');
    expect(getEmbedUrl('superembed', 'tv', 123, 2, 10)).toBe('https://multiembed.mov/?video_id=123&tmdb=1&s=2&e=10');
  });

  it('defaults to the first episode', () => {
    expect(getEmbedUrl('vidsrc_me', 'tv', 123)).toBe('https://vidsrc.me/embed/tv/123/1/1');
  });

  it('starts VidFast at the saved second', () => {
    expect(getEmbedUrl('vidfast', 'movie', 123, 1, 1, 754.8)).toBe('https://vidfast.pro/movie/123?autoPlay=true&startAt=754');
  });
});

describe('remembered sources', () => {
  beforeEach(() => localStorage.clear());

  it('falls back to the default when the saved source was removed', () => {
    localStorage.setItem('cineflex-source', 'vidking');
    localStorage.setItem('cineflex-title-sources', '{"movie-1":"vidking"}');
    expect(loadSource('movie', 1)).toBe(SOURCES[0].id);
  });

  it('keeps a source per season, and starts a new season with the one the show last used', () => {
    rememberTitleSource('superembed', 'tv', 7, 1);
    rememberTitleSource('vidsrc_me', 'tv', 7, 2);
    expect(loadSource('tv', 7, 1)).toBe('superembed');
    expect(loadSource('tv', 7, 2)).toBe('vidsrc_me');
    expect(loadSource('tv', 7, 3)).toBe('vidsrc_me');
  });

  it('uses the last pick for new titles without changing remembered ones', () => {
    rememberTitleSource('vidfast', 'movie', 7);
    savePreferredSource('superembed');
    expect(loadSource('movie', 7)).toBe('vidfast');
    expect(loadSource('tv', 7, 1)).toBe('superembed');
  });

  it('recovers from damaged storage', () => {
    localStorage.setItem('cineflex-title-sources', '{oops');
    expect(loadSource('movie', 7)).toBe(SOURCES[0].id);
    rememberTitleSource('superembed', 'movie', 7);
    expect(loadSource('movie', 7)).toBe('superembed');
  });
});
