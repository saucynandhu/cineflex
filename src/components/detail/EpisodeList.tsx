import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Play } from 'lucide-react';
import SeasonSelect from './SeasonSelect';
import ErrorMessage from '../ErrorMessage';
import { useSeasonEpisodes } from '../../hooks/useSeasonEpisodes';
import ProgressBar from '../ProgressBar';
import { useUserLists } from '../../hooks/useUserLists';
import { getImageUrl } from '../../lib/tmdb';
import { getWatchPath } from '../../lib/media';
import { cn, formatDate, formatRuntime, isUpcoming } from '../../lib/utils';
import { PlaybackProgress, progressKey, useProgressStore } from '../../store/useProgressStore';
import { Episode, Season } from '../../types/tmdb';

interface EpisodeListProps {
  tvId: string;
  seasons: Season[];
  initialSeason: number;
  fallbackImage: string | null;
}

export default function EpisodeList({ tvId, seasons, initialSeason, fallbackImage }: EpisodeListProps) {
  const [season, setSeason] = useState(initialSeason);
  const { episodes, failed, retry } = useSeasonEpisodes(tvId, season);
  const { isWatched } = useUserLists();
  const progress = useProgressStore((state) => state.progress);

  if (seasons.length === 0) {
    return <p className="py-10 text-white/60">No episodes have been announced yet.</p>;
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-4">
        <SeasonSelect seasons={seasons} value={season} onChange={setSeason} />
        {episodes && <span className="text-sm text-white/60">{episodes.length} {episodes.length === 1 ? 'episode' : 'episodes'}</span>}
      </div>

      {failed && <ErrorMessage message="Episodes didn't load." onRetry={retry} />}

      <ul className="divide-y divide-white/10">
        {!failed && !episodes && Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="flex gap-4 py-4 md:gap-6 md:py-5" aria-hidden>
            <div className="aspect-video w-32 flex-none animate-pulse rounded-md bg-white/[0.07] sm:w-44 md:w-56" />
            <div className="flex-1 space-y-3 pt-2">
              <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.07]" />
              <div className="h-3 w-full animate-pulse rounded bg-white/[0.05]" />
              <div className="h-3 w-3/4 animate-pulse rounded bg-white/[0.05]" />
            </div>
          </li>
        ))}
        {episodes?.map((episode) => (
          <EpisodeRow
            key={episode.id}
            episode={episode}
            path={getWatchPath('tv', tvId, season, episode.episode_number)}
            image={getImageUrl(episode.still_path || fallbackImage)}
            progress={progress[progressKey('tv', tvId, season, episode.episode_number)]}
            watched={isWatched(Number(tvId), 'tv', season, episode.episode_number)}
          />
        ))}
      </ul>
    </div>
  );
}

interface EpisodeRowProps {
  episode: Episode;
  path: string;
  image: string;
  watched: boolean;
  progress?: PlaybackProgress;
}

function EpisodeRow({ episode, path, image, watched, progress }: EpisodeRowProps) {
  const upcoming = isUpcoming(episode.air_date);
  const details = upcoming ? `Airs ${formatDate(episode.air_date)}` : formatRuntime(episode.runtime);
  const overview = episode.overview || (upcoming ? '' : 'No description available.');

  const content = (
    <>
      <div className="relative aspect-video w-32 flex-none overflow-hidden rounded-md bg-white/10 sm:w-44 md:w-56">
        {image && <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />}
        {!upcoming && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <Play size={32} fill="white" />
          </span>
        )}
        {progress && <ProgressBar {...progress} />}
        {watched && !progress && (
          <span className="absolute bottom-0 left-0 flex items-center gap-1 rounded-tr-md bg-black/80 px-2 py-1 text-xs font-semibold">
            <Check size={13} strokeWidth={3} className="text-[#E50914]" /> Watched
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 md:py-1">
        <h3 className="line-clamp-2 text-base font-bold md:text-lg">{episode.episode_number}. {episode.name}</h3>
        {details && <p className={cn('mt-0.5 text-sm', upcoming ? 'font-semibold text-white/80' : 'text-white/60')}>{details}</p>}
        <p className="mt-2 hidden text-sm leading-relaxed text-white/65 sm:line-clamp-2 md:line-clamp-3">{overview}</p>
      </div>
    </>
  );

  const rowClass = 'group -mx-2 flex gap-4 rounded-md px-2 py-4 md:-mx-4 md:gap-6 md:px-4 md:py-5';
  return (
    <li>
      {upcoming
        ? <div className={cn(rowClass, 'opacity-60')}>{content}</div>
        : <Link to={path} className={cn(rowClass, 'transition-colors hover:bg-white/[0.06]')}>{content}</Link>}
    </li>
  );
}
