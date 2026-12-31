import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePlayerProgress } from './usePlayerProgress';
import { useProgressStore } from '../store/useProgressStore';

const callbacks = () => ({ onFinished: vi.fn(), onRewound: vi.fn(), onEpisodeChange: vi.fn() });
const frame = {} as Window;
const iframeRef = { current: { contentWindow: frame } as HTMLIFrameElement };
const episode = { type: 'tv' as const, id: '1396', season: 1, episode: 2 };

function send(currentTime: number, overrides: object = {}, source: unknown = frame) {
  const event = new Event('message');
  Object.assign(event, {
    source,
    data: { type: 'PLAYER_EVENT', data: { event: 'timeupdate', currentTime, duration: 1000, tmdbId: 1396, season: 1, episode: 2, ...overrides } },
  });
  window.dispatchEvent(event);
}
const saved = () => useProgressStore.getState().progress['tv-1396-1-2'];

describe('usePlayerProgress', () => {
  beforeEach(() => useProgressStore.setState({ progress: {} }));

  it('saves the position, including the last one when leaving', () => {
    const { unmount } = renderHook(() => usePlayerProgress(iframeRef, episode, callbacks()));
    send(100);
    expect(saved()?.time).toBe(100);
    send(102);
    unmount();
    expect(saved()?.time).toBe(102);
  });

  it('ignores other frames, other episodes and the zero sent before seeking', () => {
    renderHook(() => usePlayerProgress(iframeRef, episode, callbacks()));
    send(500);
    send(600, { event: 'pause' }, window);
    send(600, { event: 'pause', episode: 3 });
    send(0, { event: 'pause' });
    expect(saved()?.time).toBe(500);
  });

  it('clears the position and reports finishing once', () => {
    const onFinished = vi.fn();
    renderHook(() => usePlayerProgress(iframeRef, episode, { ...callbacks(), onFinished }));
    send(500);
    send(960);
    send(970);
    expect(saved()).toBeUndefined();
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('keeps the place in the last scene of a movie that already counts as finished', () => {
    const onFinished = vi.fn();
    const movie = { type: 'movie' as const, id: '1396', season: 1, episode: 1 };
    renderHook(() => usePlayerProgress(iframeRef, movie, { ...callbacks(), onFinished }));
    const position = () => useProgressStore.getState().progress['movie-1396']?.time;
    send(925);
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(position()).toBe(925);
    send(960);
    expect(position()).toBeUndefined();
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('reports going back into a finished video, but not the jump to 0 at the end', () => {
    const onRewound = vi.fn();
    renderHook(() => usePlayerProgress(iframeRef, episode, { ...callbacks(), onRewound }));
    send(960);
    send(0);
    expect(onRewound).not.toHaveBeenCalled();
    send(400);
    send(401);
    expect(onRewound).toHaveBeenCalledTimes(1);
    expect(saved()?.time).toBe(400);
  });

  it('reports once when the player moves to another episode, without saving it here', () => {
    const onEpisodeChange = vi.fn();
    renderHook(() => usePlayerProgress(iframeRef, episode, { ...callbacks(), onEpisodeChange }));
    send(500);
    send(40, { season: 2, episode: 1 });
    send(41, { season: 2, episode: 1 });
    send(42, { episode: 9, tmdbId: 1 });
    expect(onEpisodeChange.mock.calls).toEqual([[2, 1]]);
    expect(saved()?.time).toBe(500);
  });

  it('follows VidSrc.me through several episodes, but not its first report', () => {
    const onEpisodeChange = vi.fn();
    const post = (data: unknown) => window.dispatchEvent(new MessageEvent('message', { data, source: frame }));
    const { rerender } = renderHook(
      (playing: typeof episode) => usePlayerProgress(iframeRef, playing, { ...callbacks(), onEpisodeChange }),
      { initialProps: episode }
    );
    post({ type: 'PLAYER_TITLE', title: 'Show 2008 · S07 E07' });
    expect(onEpisodeChange).not.toHaveBeenCalled();
    post({ type: 'PLAYER_TITLE', title: 'Show 2008 · S08 E01' });
    rerender({ ...episode, season: 8, episode: 1 });
    post({ type: 'TV_STATE', season: 8, episode: 2 });
    post({ type: 'PLAYER_TITLE', title: 'Show 2008' });
    expect(onEpisodeChange.mock.calls).toEqual([[8, 1], [8, 2]]);
  });
});
