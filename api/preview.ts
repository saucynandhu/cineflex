import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * Link previews. vercel.json sends only chat and social crawlers here (they
 * don't run the app's JavaScript); people always get the normal app.
 */

interface TitleInfo {
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  backdrop_path?: string | null;
  poster_path?: string | null;
}

const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildPreviewHtml(info: TitleInfo | null, url: string): string {
  const name = info?.title || info?.name;
  const year = (info?.release_date || info?.first_air_date || '').slice(0, 4);
  const title = name ? `${name}${year ? ` (${year})` : ''}` : 'Cineflex';
  const description = info?.overview || 'Browse trending movies and TV shows, keep a list, and pick up where you left off.';
  const image = info?.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${info.backdrop_path}`
    : info?.poster_path ? `https://image.tmdb.org/t/p/w500${info.poster_path}` : '';

  const tags: [string, string, string][] = [
    ['property', 'og:site_name', 'Cineflex'],
    ['property', 'og:type', 'website'],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:url', url],
    ['name', 'description', description],
    ['name', 'theme-color', '#E50914'],
    ['name', 'twitter:card', image ? 'summary_large_image' : 'summary'],
  ];
  if (image) tags.push(['property', 'og:image', image]);

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>${
    tags.map(([attribute, key, value]) => `<meta ${attribute}="${key}" content="${escapeHtml(value)}">`).join('')
  }</head><body><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></body></html>`;
}

async function fetchTitle(type: string, id: string): Promise<TitleInfo | null> {
  const key = process.env.VITE_TMDB_API_KEY;
  if (!key || !/^(movie|tv)$/.test(type) || !/^\d+$/.test(id)) return null;
  try {
    const response = await fetch(`https://api.themoviedb.org/3/${type}/${id}?api_key=${key}&language=en-US`, {
      signal: AbortSignal.timeout(4000),
    });
    return response.ok ? await response.json() as TitleInfo : null;
  } catch {
    return null;
  }
}

export default async function handler(
  req: IncomingMessage & { query: Record<string, string | string[] | undefined> },
  res: ServerResponse
) {
  const type = String(req.query.type ?? '');
  const id = String(req.query.id ?? '');
  const info = await fetchTitle(type, id);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Never cached, so this page can't be served to a person asking for the same address.
  res.setHeader('Cache-Control', 'private, no-store');
  res.end(buildPreviewHtml(info, `https://${req.headers.host}/${info ? `${type}/${id}` : ''}`));
}
