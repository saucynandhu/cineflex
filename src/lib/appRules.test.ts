import { expect, it } from 'vitest';
import rules from '../../public/app/rules.json';
import { getEmbedUrl, type SourceId } from './sources';

const isListed = (host: string, domains: string[]) => domains.some((domain) => host === domain || host.endsWith(`.${domain}`));

it('lists plain domains, which both apps match by', () => {
  for (const domain of [...rules.block, ...rules.open]) expect(domain).toMatch(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/);
});

it('never blocks a player or a service the site needs', () => {
  const players = (['vidfast', 'vidsrc_me', 'superembed'] satisfies SourceId[]).map((id) => new URL(getEmbedUrl(id, 'movie', 1)!).host);
  for (const host of [...players, 'netflixdupe.vercel.app', 'api.themoviedb.org', 'image.tmdb.org', 'www.youtube.com']) {
    expect(isListed(host, rules.block), host).toBe(false);
  }
});
