import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatDate, formatRuntime, isUpcoming, parseDate } from './utils';

describe('dates', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 15, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('reads TMDB dates as local days', () => {
    const date = parseDate('2026-06-15')!;
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 5, 15]);
  });

  it('treats today as released and tomorrow as upcoming', () => {
    expect(isUpcoming('2026-06-15')).toBe(false);
    expect(isUpcoming('2026-06-16')).toBe(true);
  });

  it('handles missing dates', () => {
    expect(isUpcoming('')).toBe(false);
    expect(formatDate(undefined)).toBe('Coming Soon');
  });
});

describe('formatRuntime', () => {
  it('formats hours and minutes, and hides unknown runtimes', () => {
    expect(formatRuntime(142)).toBe('2h 22m');
    expect(formatRuntime(120)).toBe('2h');
    expect(formatRuntime(45)).toBe('45m');
    expect(formatRuntime(0)).toBe('');
  });
});
