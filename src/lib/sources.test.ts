import { beforeEach, describe, expect, it } from 'vitest';
import { getEmbedUrl, loadPreferredSource, SOURCES } from './sources';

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

describe('loadPreferredSource', () => {
  beforeEach(() => localStorage.clear());

  it('falls back to the default when the saved source was removed', () => {
    localStorage.setItem('cineflex-source', 'vidking');
    expect(loadPreferredSource()).toBe(SOURCES[0].id);
  });
});
