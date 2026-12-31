import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Plus, Check, CheckCheck, X, Play, Star } from 'lucide-react';
import { getImageUrl } from '../lib/tmdb';
import ProgressBar from './ProgressBar';
import { useListToggle } from '../hooks/useListToggle';
import { useMarkWatched } from '../hooks/useMarkWatched';
import { cn, isUpcoming } from '../lib/utils';
import { getDetailPath, getMediaType, getTitle, getWatchPath, getYear, isStoredItem } from '../lib/media';
import { progressKey, useProgressStore } from '../store/useProgressStore';
import { MediaCardItem } from '../types/tmdb';

interface MediaCardProps {
  item: MediaCardItem;
  type?: 'movie' | 'tv' | 'all';
  listType?: 'continue_watching' | 'watch_later' | 'watched';
  /** When set, the card shows a remove button. */
  onRemove?: (id: number, type: 'movie' | 'tv') => void;
  /** Fill the grid cell instead of using the fixed row width. */
  fluid?: boolean;
}

export default function MediaCard({ item, type, listType, onRemove, fluid }: MediaCardProps) {
  const mediaType = getMediaType(item, type === 'all' ? undefined : type);
  const { inList, toggle } = useListToggle(item, mediaType);
  const markWatched = useMarkWatched();
  const [imageState, setImageState] = useState<'loading' | 'loaded' | 'failed'>('loading');

  const stored = isStoredItem(item);
  const id = Number(stored ? item.tmdbId : item.id);
  const title = getTitle(item);
  const year = getYear(item);
  const upcoming = !stored && isUpcoming(item.release_date || item.first_air_date);
  const image = getImageUrl(stored ? item.backdropPath || item.posterPath : item.backdrop_path || item.poster_path);

  const episodeLabel = stored && item.type === 'tv' && item.season && item.episode && listType !== 'watch_later'
    ? `S${item.season} E${item.episode}${item.episodeName ? ` · ${item.episodeName}` : ''}`
    : null;

  const showProgress = stored && (listType === 'continue_watching' || listType === 'watched');
  const progress = useProgressStore((state) => showProgress
    ? state.progress[progressKey(mediaType, id, item.season, item.episode)]
    : undefined);

  const detailPath = getDetailPath(mediaType, id);
  const watchPath = getWatchPath(mediaType, id, (stored && item.season) || 1, (stored && item.episode) || 1);
  const mainPath = listType === 'continue_watching' ? watchPath : detailPath;

  return (
    <article className={cn('card', fluid && 'card--fluid')}>
      <div className="card__media">
        <Link to={mainPath} className="card__link">
          {image && imageState !== 'failed' ? (
            <img
              className={cn('card__image', imageState === 'loaded' && 'is-loaded')}
              src={image}
              alt={title}
              loading="lazy"
              decoding="async"
              onLoad={() => setImageState('loaded')}
              onError={() => setImageState('failed')}
            />
          ) : (
            <span className="card__fallback">{title}</span>
          )}
          <span className="card__shade" />
          {progress && <ProgressBar {...progress} />}
        </Link>

        {upcoming && (
          <div className="card__upcoming-badge">
            <Calendar size={11} aria-hidden />
            Upcoming
          </div>
        )}

        <div className="card__actions">
          <button
            type="button"
            className={cn('card__action-btn', inList && 'active')}
            onClick={toggle}
            title={inList ? 'Remove from My List' : 'Add to My List'}
            aria-label={inList ? `Remove ${title} from My List` : `Add ${title} to My List`}
          >
            {inList ? <Check size={18} /> : <Plus size={18} />}
          </button>
          {listType === 'continue_watching' && (
            <button
              type="button"
              className="card__action-btn"
              onClick={() => markWatched(id, mediaType, title)}
              title={mediaType === 'tv' ? 'Mark whole series as watched' : 'Mark as watched'}
              aria-label={mediaType === 'tv' ? `Mark all of ${title} as watched` : `Mark ${title} as watched`}
            >
              <CheckCheck size={18} />
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              className="card__action-btn"
              onClick={() => onRemove(id, mediaType)}
              title="Remove from this row"
              aria-label={`Remove ${title} from this row`}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {!upcoming && (
          <Link to={watchPath} className="card__play" aria-label={`Play ${title}`}>
            <Play size={18} fill="currentColor" className="translate-x-px" />
          </Link>
        )}
      </div>

      {/* Same destination as the image, so it is skipped by keyboard and screen readers */}
      <Link to={mainPath} className="card__caption" tabIndex={-1} aria-hidden>
        <p className="card__title">{title}</p>
        <p className="card__meta">
          {episodeLabel ? (
            <span className="truncate">{episodeLabel}</span>
          ) : (
            <>
              {year && <span>{year}</span>}
              {!stored && !upcoming && item.vote_average > 0 && (
                <span className="flex items-center gap-1">
                  <Star size={11} fill="currentColor" />
                  {item.vote_average.toFixed(1)}
                </span>
              )}
              {!type || type === 'all' ? <span>{mediaType === 'tv' ? 'Series' : 'Movie'}</span> : null}
            </>
          )}
        </p>
      </Link>
    </article>
  );
}
