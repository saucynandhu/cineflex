import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Play } from 'lucide-react';
import SeasonSelect from './SeasonSelect';
import { ExpandButton } from './SimilarGrid';
import ErrorMessage from '../ErrorMessage';
import { useSeasonEpisodes } from '../../hooks/useSeasonEpisodes';
import ProgressBar from '../ProgressBar';
import { useUserLists } from '../../hooks/useUserLists';
import { getImageUrl } from '../../lib/tmdb';
import { getWatchPath } from '../../lib/media';
import { cn, formatDate, isUpcoming } from '../../lib/utils';
import { PlaybackProgress, progressKey, useProgressStore } from '../../store/useProgressStore';
import { Episode, Season } from '../../types/tmdb';

const FIRST_SHOWN = 10;

interface EpisodeListProps {
  tvId: string;
  seasons: Season[];
  initialSeason: number;
  /** The episode to continue with, highlighted in its season. */
  currentEpisode?: number;
  fallbackImage: string | null;
}

export default function EpisodeList({ tvId, seasons, initialSeason, currentEpisode, fallbackImage }: EpisodeListProps) {
  const [season, setSeason] = useState(initialSeason);
  const [expanded, setExpanded] = useState((currentEpisode || 0) > FIRST_SHOWN);
  const { episodes, failed, retry } = useSeasonEpisodes(tvId, season);
  const { isWatched } = useUserLists();
  const progress = useProgressStore((state) => state.progress);

  return (
    <section>
      <div className="mb-3 mt-8 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold md:text-2xl">Episodes</h2>
        {seasons.length > 0 && <SeasonSelect seasons={seasons} value={season} onChange={(next) => { setSeason(next); setExpanded(false); }} />}
      </div>

      {seasons.length === 0 && <p className="py-6 text-white/60">No episodes have been announced yet.</p>}
      {failed && <ErrorMessage message="Episodes didn't load." onRetry={retry} />}

      <ul className="divide-y divide-[#404040] border-b border-[#404040]">
        {seasons.length > 0 && !failed && !episodes && Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="flex gap-4 py-5" aria-hidden>
            <div className="aspect-video w-32 flex-none animate-pulse rounded bg-white/[0.07] md:ml-12" />
            <div className="flex-1 space-y-3 pt-2">
              <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.07]" />
              <div className="h-3 w-full animate-pulse rounded bg-white/[0.05]" />
            </div>
          </li>
        ))}
        {episodes?.slice(0, expanded ? undefined : FIRST_SHOWN).map((episode) => (
          <EpisodeRow
            key={episode.id}
            episode={episode}
            current={season === initialSeason && episode.episode_number === currentEpisode}
            path={getWatchPath('tv', tvId, season, episode.episode_number)}
            image={getImageUrl(episode.still_path || fallbackImage)}
            progress={progress[progressKey('tv', tvId, season, episode.episode_number)]}
            watched={isWatched(Number(tvId), 'tv', season, episode.episode_number)}
          />
        ))}
      </ul>
      {episodes && episodes.length > FIRST_SHOWN && <ExpandButton expanded={expanded} onToggle={() => setExpanded(!expanded)} />}
    </section>
  );
}

interface EpisodeRowProps {
  episode: Episode;
  path: string;
  image: string;
  watched: boolean;
  current: boolean;
  progress?: PlaybackProgress;
}

function EpisodeRow({ episode, path, image, watched, current, progress }: EpisodeRowProps) {
  const upcoming = isUpcoming(episode.air_date);
  const details = upcoming ? formatDate(episode.air_date) : episode.runtime ? `${episode.runtime}m` : '';
  const overview = episode.overview || (upcoming ? '' : 'No description available.');

  const content = (
    <>
      <span className="hidden w-8 flex-none text-center text-2xl text-[#d2d2d2] md:block" aria-hidden>{episode.episode_number}</span>
      <div className="relative aspect-video w-32 flex-none overflow-hidden rounded bg-white/10">
        {image && <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />}
        {!upcoming && (
          <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <span className="btn-round bg-black/50"><Play size={18} fill="white" className="translate-x-px" /></span>
          </span>
        )}
        {progress && <ProgressBar {...progress} />}
        {watched && !progress && (
          <span className="absolute bottom-0 left-0 flex items-center gap-1 rounded-tr bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold">
            <Check size={12} strokeWidth={3} className="text-[#E50914]" /> Watched
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-3 text-sm font-bold md:text-base">
          <h3 className="line-clamp-2"><span className="md:sr-only">{episode.episode_number}. </span>{episode.name}</h3>
          {details && <span className="flex-none font-normal">{upcoming && <span className="sr-only">Airs </span>}{details}</span>}
        </div>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug text-[#d2d2d2] md:line-clamp-3 md:text-sm">{overview}</p>
      </div>
    </>
  );

  const rowClass = cn('group flex items-center gap-4 rounded py-4 md:px-4 md:py-5', current && 'bg-[#333] max-md:-mx-4 max-md:px-4');
  return (
    <li>
      {upcoming
        ? <div className={cn(rowClass, 'opacity-60')}>{content}</div>
        : <Link to={path} className={cn(rowClass, 'transition-colors hover:bg-white/[0.06]')} aria-current={current || undefined}>{content}</Link>}
    </li>
  );
}
