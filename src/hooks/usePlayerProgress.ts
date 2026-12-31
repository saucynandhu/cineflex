import { RefObject, useEffect, useRef } from 'react';
import { MediaType } from '../lib/media';
import { isFinished, isWorthResuming, MIN_RESUME_SECONDS, progressKey, useProgressStore } from '../store/useProgressStore';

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

/** VidSrc.me reports no position, only which episode it is on. */
export function parseEpisodeMessage(message: unknown): { season: number; episode: number } | null {
  if (typeof message !== 'object' || message === null) return null;
  const { type, title, season, episode } = message as Record<string, unknown>;
  // Titles look like "Breaking Bad 2008 · S01 E03".
  const [, s, e] = type === 'TV_STATE' ? [null, season, episode]
    : type === 'PLAYER_TITLE' ? String(title).match(/\bS(\d+) ?E(\d+)$/) ?? []
      : [];
  return Number(s) > 0 && Number(e) > 0 ? { season: Number(s), episode: Number(e) } : null;
}

interface Playing {
  type: MediaType;
  id: string;
  season: number;
  episode: number;
}

interface PlayerCallbacks {
  onFinished: () => void;
  /** The viewer went back into the video after reaching the end. */
  onRewound: () => void;
  /** The player moved to another episode by itself, e.g. with its own Next button. */
  onEpisodeChange: (season: number, episode: number) => void;
}

/** Remembers how far playback got, for players that report it. */
export function usePlayerProgress(
  iframeRef: RefObject<HTMLIFrameElement | null>,
  { type, id, season, episode }: Playing,
  callbacks: PlayerCallbacks
) {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;
  // Outlives the effect below, which restarts on every episode while the iframe stays.
  const lastReported = useRef<{ frame: MessageEventSource; episode: string } | null>(null);

  useEffect(() => {
    const key = progressKey(type, id, season, episode);
    const { save, clear } = useProgressStore.getState();
    let latest: PlayerPosition | null = null;
    let savedAt = 0;
    let finished = false;
    let movedOn = false;

    const flush = () => {
      if (!latest) return;
      save(key, latest.time, latest.duration);
      savedAt = Date.now();
      latest = null;
    };

    const onMessage = (event: MessageEvent) => {
      // Sources move between domains, so trust the frame itself rather than an origin list.
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const reported = type === 'tv' && parseEpisodeMessage(event.data);
      if (reported) {
        const last = lastReported.current;
        const name = `${reported.season}-${reported.episode}`;
        lastReported.current = { frame: event.source, episode: name };
        // Only a change counts: the first report is the episode we asked for, however it's numbered.
        if (last?.frame === event.source && last.episode !== name && name !== `${season}-${episode}`) {
          callbacksRef.current.onEpisodeChange(reported.season, reported.episode);
        }
        return;
      }
      const position = parsePlayerMessage(event.data);
      if (!position || position.tmdbId !== Number(id)) return;
      if (type === 'tv' && (position.season !== season || position.episode !== episode)) {
        // Reported once; this effect restarts when the page catches up.
        if (!movedOn && position.season! > 0 && position.episode! > 0) {
          movedOn = true;
          callbacksRef.current.onEpisodeChange(position.season!, position.episode!);
        }
        return;
      }

      if (isFinished(type, position.time, position.duration)) {
        if (!finished) {
          finished = true;
          callbacksRef.current.onFinished();
        }
        if (!isWorthResuming(position.time, position.duration)) {
          latest = null;
          if (useProgressStore.getState().progress[key]) clear(key);
          return;
        }
      } else if (finished) {
        // Players can jump to 0 when a video ends, which isn't watching it again.
        if (position.time < MIN_RESUME_SECONDS) return;
        finished = false;
        callbacksRef.current.onRewound();
      }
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
