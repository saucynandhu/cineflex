import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import SeasonSelect from './detail/SeasonSelect';
import { useSeasonEpisodes } from '../hooks/useSeasonEpisodes';
import { getWatchPath } from '../lib/media';
import { cn, formatDate, isUpcoming } from '../lib/utils';
import { Season } from '../types/tmdb';

interface EpisodePickerProps {
  tvId: string;
  seasons: Season[];
  season: number;
  episode: number;
  onClose: () => void;
}

/** Side panel in the player for jumping to another episode. */
export default function EpisodePicker({ tvId, seasons, season, episode, onClose }: EpisodePickerProps) {
  const [selected, setSelected] = useState(season);
  const { episodes, failed, retry } = useSeasonEpisodes(tvId, selected);
  const closeRef = useRef<HTMLButtonElement>(null);
  const currentRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      opener?.focus();
    };
  }, [onClose]);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' });
  }, [episodes]);

  return (
    <div className="absolute inset-0 z-30">
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Episodes"
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'tween', duration: 0.25, ease: 'easeOut' }}
        className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-[#181818]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 p-4">
          <SeasonSelect seasons={seasons} value={selected} onChange={setSelected} />
          <button ref={closeRef} type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center" aria-label="Close episodes">
            <X size={22} />
          </button>
        </div>
        <div className="custom-scrollbar flex-1 overflow-y-auto py-2">
          {failed && (
            <p className="p-6 text-center text-sm text-white/70">
              Episodes didn't load.{' '}
              <button type="button" onClick={retry} className="font-bold text-white underline underline-offset-4">Try again</button>
            </p>
          )}
          {!failed && !episodes && Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="mx-4 my-3 h-9 animate-pulse rounded bg-white/[0.07]" />
          ))}
          {episodes?.map((item) => {
            const current = selected === season && item.episode_number === episode;
            const upcoming = isUpcoming(item.air_date);
            const content = (
              <>
                <span className="w-6 flex-none text-right tabular-nums text-white/60">{item.episode_number}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{item.name}</span>
                {upcoming && <span className="flex-none text-xs text-white/60">{formatDate(item.air_date)}</span>}
                {current && <span className="flex-none text-xs font-bold text-white/80">Playing</span>}
              </>
            );
            const rowClass = 'flex min-h-12 items-center gap-3 border-l-4 px-3 py-2 text-sm';
            return upcoming ? (
              <div key={item.id} className={cn(rowClass, 'border-transparent opacity-60')}>{content}</div>
            ) : (
              <Link
                key={item.id}
                ref={current ? currentRef : undefined}
                to={getWatchPath('tv', tvId, selected, item.episode_number)}
                replace
                onClick={onClose}
                aria-current={current || undefined}
                className={cn(
                  rowClass,
                  'transition-colors hover:bg-white/10 focus-visible:outline-offset-[-2px]',
                  current ? 'border-[#E50914] bg-white/5' : 'border-transparent'
                )}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
