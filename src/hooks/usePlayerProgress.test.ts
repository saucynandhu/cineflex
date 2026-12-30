import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePlayerProgress } from './usePlayerProgress';
import { useProgressStore } from '../store/useProgressStore';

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
    const { unmount } = renderHook(() => usePlayerProgress(iframeRef, episode, vi.fn()));
    send(100);
    expect(saved()?.time).toBe(100);
    send(102);
    unmount();
    expect(saved()?.time).toBe(102);
  });

  it('ignores other frames, other episodes and the zero sent before seeking', () => {
    renderHook(() => usePlayerProgress(iframeRef, episode, vi.fn()));
    send(500);
    send(600, { event: 'pause' }, window);
    send(600, { event: 'pause', episode: 3 });
    send(0, { event: 'pause' });
    expect(saved()?.time).toBe(500);
  });

  it('clears the position and reports finishing once', () => {
    const onFinished = vi.fn();
    renderHook(() => usePlayerProgress(iframeRef, episode, onFinished));
    send(500);
    send(960);
    send(970);
    expect(saved()).toBeUndefined();
    expect(onFinished).toHaveBeenCalledTimes(1);
  });
});
