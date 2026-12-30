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
const MIN_RESUME_SECONDS = 30;
/** Past this point only the credits are left. */
const FINISHED_FRACTION = 0.95;

export function progressKey(type: MediaType, id: number | string, season?: number, episode?: number): string {
  return type === 'tv' ? `tv-${id}-${season || 1}-${episode || 1}` : `movie-${id}`;
}

export const isFinished = (time: number, duration: number) => duration > 0 && time / duration >= FINISHED_FRACTION;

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
        if (time < MIN_RESUME_SECONDS || !(duration > 0) || isFinished(time, duration)) return;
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
