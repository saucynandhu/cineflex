import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { MediaType } from '../lib/media';

/** How far into a movie or episode the viewer got, in seconds. */
export interface PlaybackProgress {
  time: number;
  duration: number;
  updatedAt: number;
}

export type ProgressMap = Record<string, PlaybackProgress>;

interface ProgressState {
  progress: ProgressMap;
  save: (key: string, time: number, duration: number) => void;
  clear: (key: string) => void;
  replace: (progress: ProgressMap) => void;
}

const MAX_ENTRIES = 300;
/** Anything earlier isn't worth resuming, and players briefly report 0 before they seek. */
export const MIN_RESUME_SECONDS = 30;
/** Credits as a share of the running time: about 7 minutes of a 90-minute movie, 2 of a 45-minute episode. */
const CREDITS_FRACTION = { movie: 0.08, tv: 0.05 };
const MAX_CREDITS_SECONDS = 10 * 60;
const DAY_MS = 86_400_000;

export function progressKey(type: MediaType, id: number | string, season?: number, episode?: number): string {
  return type === 'tv' ? `tv-${id}-${season || 1}-${episode || 1}` : `movie-${id}`;
}

/** True once only the credits should be left. */
export const isFinished = (type: MediaType, time: number, duration: number) =>
  duration > 0 && duration - time <= Math.min(duration * CREDITS_FRACTION[type], MAX_CREDITS_SECONDS);

/** A movie can count as finished while its last scene is still on, so the position is kept a little longer. */
export const isWorthResuming = (time: number, duration: number) =>
  time >= MIN_RESUME_SECONDS && duration > 0 && duration - time > duration * 0.05;

/** Where to start playing. After a day, a finished title starts over instead of at its last minutes. */
export function getResumeTime(type: MediaType, saved: PlaybackProgress | undefined, now = Date.now()): number | undefined {
  if (!saved || (isFinished(type, saved.time, saved.duration) && now - saved.updatedAt > DAY_MS)) return undefined;
  return saved.time;
}

/** Keep only the most recently updated entries. */
export function trimProgress(progress: ProgressMap): ProgressMap {
  const entries = Object.entries(progress);
  if (entries.length <= MAX_ENTRIES) return progress;
  return Object.fromEntries(entries.sort(([, a], [, b]) => b.updatedAt - a.updatedAt).slice(0, MAX_ENTRIES));
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      progress: {},
      save: (key, time, duration) => {
        if (!isWorthResuming(time, duration)) return;
        set((state) => ({
          progress: trimProgress({ ...state.progress, [key]: { time, duration, updatedAt: Date.now() } }),
        }));
      },
      clear: (key) => set((state) => {
        const { [key]: _removed, ...rest } = state.progress;
        return { progress: rest };
      }),
      replace: (progress) => set({ progress }),
    }),
    { name: 'cineflex-progress', storage: createJSONStorage(() => localStorage) }
  )
);
