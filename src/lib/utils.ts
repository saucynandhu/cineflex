import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * TMDB dates are plain "YYYY-MM-DD". `new Date()` would read them as UTC and
 * shift them a day in some timezones, so build a local date instead.
 */
export function parseDate(dateString: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateString || '');
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function isUpcoming(dateString: string | null | undefined): boolean {
  const date = parseDate(dateString);
  return !!date && date.getTime() > Date.now();
}

export function formatDate(dateString: string | null | undefined): string {
  const date = parseDate(dateString);
  if (!date) return 'Coming Soon';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

/** 142 -> "2h 22m". Empty string when TMDB has no runtime. */
export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ');
}
