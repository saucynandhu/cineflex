import { RefObject, useEffect, useRef } from 'react';
import { MediaType } from '../lib/media';
import { isFinished, progressKey, useProgressStore } from '../store/useProgressStore';

const SAVE_EVERY_MS = 5000;

export interface PlayerPosition {
  event: string;
  time: number;
  duration: number;
  tmdbId: number;
  season: number | null;
  episode: number | null;
}

/** Reads the position out of a player's message, or returns null for any other message. */
export function parsePlayerMessage(message: unknown): PlayerPosition | null {
  if (typeof message !== 'object' || message === null) return null;
  const { type, data } = message as { type?: unknown; data?: Record<string, unknown> };
  if (type !== 'PLAYER_EVENT' || typeof data !== 'object' || data === null) return null;
  const { event, currentTime, duration, tmdbId, season, episode } = data;
  if (typeof event !== 'string' || !Number.isFinite(currentTime) || !Number.isFinite(duration)) return null;
  return {
    event,
    time: currentTime as number,
    duration: duration as number,
    tmdbId: Number(tmdbId),
    season: season == null ? null : Number(season),
    episode: episode == null ? null : Number(episode),
  };
}

interface Playing {
  type: MediaType;
  id: string;
  season: number;
  episode: number;
}

/** Remembers how far playback got, for players that report it. */
export function usePlayerProgress(
  iframeRef: RefObject<HTMLIFrameElement | null>,
  { type, id, season, episode }: Playing,
  onFinished: () => void
) {
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    const key = progressKey(type, id, season, episode);
    const { save, clear } = useProgressStore.getState();
    let latest: PlayerPosition | null = null;
    let savedAt = 0;
    let finished = false;

    const flush = () => {
      if (!latest) return;
      save(key, latest.time, latest.duration);
      savedAt = Date.now();
      latest = null;
    };

    const onMessage = (event: MessageEvent) => {
      // Sources move between domains, so trust the frame itself rather than an origin list.
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const position = parsePlayerMessage(event.data);
      if (!position || position.tmdbId !== Number(id)) return;
      if (type === 'tv' && (position.season !== season || position.episode !== episode)) return;

      if (isFinished(position.time, position.duration)) {
        latest = null;
        if (!finished) {
          finished = true;
          clear(key);
          onFinishedRef.current();
        }
        return;
      }
      finished = false;
      latest = position;
      if (position.event === 'pause' || Date.now() - savedAt >= SAVE_EVERY_MS) flush();
    };

    window.addEventListener('message', onMessage);
    window.addEventListener('pagehide', flush);
    return () => {
      flush();
      window.removeEventListener('message', onMessage);
      window.removeEventListener('pagehide', flush);
    };
  }, [iframeRef, type, id, season, episode]);
}
