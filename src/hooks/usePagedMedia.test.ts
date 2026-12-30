import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { usePagedMedia } from './usePagedMedia';
import { MediaBase } from '../types/tmdb';

const movie = (id: number) => ({ id, title: `Movie ${id}`, media_type: 'movie' }) as MediaBase;

describe('usePagedMedia', () => {
  it('appends pages without duplicates and stops at the end', async () => {
    const fetchPage = vi.fn(async (page: number) => ({
      results: page === 1 ? [movie(1), movie(2)] : [movie(2), movie(3)],
      total_pages: 2,
    }));
    const { result } = renderHook(() => usePagedMedia(fetchPage));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(() => result.current.loadMore());
    expect(result.current.items.map((item) => item.id)).toEqual([1, 2, 3]);
    expect(result.current.hasMore).toBe(false);
  });

  it('keeps loaded titles when a later page fails, and can retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let fail = true;
    const fetchPage = async (page: number) => {
      if (page === 2 && fail) throw new Error('offline');
      return { results: [movie(page)], total_pages: 2 };
    };
    const { result } = renderHook(() => usePagedMedia(fetchPage));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(() => result.current.loadMore());
    expect(result.current.moreStatus).toBe('error');
    expect(result.current.items).toHaveLength(1);
    fail = false;
    await act(() => result.current.loadMore());
    expect(result.current.items).toHaveLength(2);
  });

  it('ignores a slow response for an earlier query', async () => {
    let finishSlow!: (value: { results: MediaBase[]; total_pages: number }) => void;
    const slow = () => new Promise<{ results: MediaBase[]; total_pages: number }>((resolve) => { finishSlow = resolve; });
    const fast = async () => ({ results: [movie(9)], total_pages: 1 });
    const { result, rerender } = renderHook(({ fetchPage }) => usePagedMedia(fetchPage), { initialProps: { fetchPage: slow as () => Promise<{ results: MediaBase[]; total_pages: number }> } });
    rerender({ fetchPage: fast });
    await waitFor(() => expect(result.current.items[0]?.id).toBe(9));
    await act(async () => finishSlow({ results: [movie(1)], total_pages: 1 }));
    expect(result.current.items[0].id).toBe(9);
  });
});
