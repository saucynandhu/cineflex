import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { buildPreviewHtml } from '../../api/preview';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('link previews', () => {
  it('describes the title and escapes its text', () => {
    const html = buildPreviewHtml({ title: 'A "B" <C>', release_date: '2008-07-16', overview: 'x & y', backdrop_path: '/b.jpg' }, 'https://site/movie/1');
    expect(html).toContain('content="A &quot;B&quot; &lt;C&gt; (2008)"');
    expect(html).toContain('content="x &amp; y"');
    expect(html).toContain('https://image.tmdb.org/t/p/w1280/b.jpg');
  });

  it('falls back to a general preview for bad input, without calling TMDB', async () => {
    vi.stubEnv('VITE_TMDB_API_KEY', 'test');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const res = { setHeader: vi.fn(), end: vi.fn() };
    await handler({ query: { type: 'movie', id: '1/../../x' }, headers: { host: 'site' } } as never, res as never);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(res.end.mock.calls[0][0]).toContain('content="Cineflex"');
  });
});
