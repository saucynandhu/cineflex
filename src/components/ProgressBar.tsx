import { formatRuntime } from '../lib/utils';

/** Thin red bar along the bottom edge of an image, showing how much was watched. */
export default function ProgressBar({ time, duration }: { time: number; duration: number }) {
  const minutesLeft = Math.max(1, Math.round((duration - time) / 60));
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 bg-white/30" role="img" aria-label={`${formatRuntime(minutesLeft)} left`}>
      <div className="h-full bg-[#E50914]" style={{ width: `${Math.min(100, (time / duration) * 100)}%` }} />
    </div>
  );
}
