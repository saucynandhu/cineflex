import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, CheckCheck, Info, Play, Star, X } from 'lucide-react';
import CardImage from './CardImage';
import ProgressBar from './ProgressBar';
import TrailerBackdrop, { canPlayTrailer } from './detail/TrailerBackdrop';
import { useCardArt } from '../hooks/useCardArt';
import { useCardHover } from '../hooks/useCardHover';
import { useListToggle } from '../hooks/useListToggle';
import { useMarkWatched } from '../hooks/useMarkWatched';
import { cn, formatRuntime, isUpcoming } from '../lib/utils';
import { getDetailPath, getMediaType, getTitle, getTrailer, getWatchPath, getYear, isStoredItem } from '../lib/media';
import { getDetails } from '../lib/tmdb';
import { progressKey, useProgressStore } from '../store/useProgressStore';
import { MediaCardItem, MediaDetails } from '../types/tmdb';

interface MediaCardProps {
  item: MediaCardItem;
  type?: 'movie' | 'tv' | 'all';
  listType?: 'continue_watching' | 'watch_later' | 'watched';
  /** When set, the card shows a remove button. */
  onRemove?: (id: number, type: 'movie' | 'tv') => void;
  /** Fill the grid cell instead of using the fixed row width. */
  fluid?: boolean;
  /** Red label at the bottom, such as "New Episode". */
  badge?: string;
}

export default function MediaCard({ item, type, listType, onRemove, fluid, badge }: MediaCardProps) {
  const mediaType = getMediaType(item, type === 'all' ? undefined : type);
  const { inList, toggle } = useListToggle(item, mediaType);
  const markWatched = useMarkWatched();
  const ref = useRef<HTMLElement>(null);
  const art = useCardArt(ref, item, mediaType);

  const stored = isStoredItem(item);
  const id = Number(stored ? item.tmdbId : item.id);
  const title = getTitle(item);
  const upcoming = !stored && isUpcoming(item.release_date || item.first_air_date);
  const label = upcoming ? 'Upcoming' : badge;

  const showProgress = stored && (listType === 'continue_watching' || listType === 'watched');
  const progress = useProgressStore((state) => showProgress
    ? state.progress[progressKey(mediaType, id, item.season, item.episode)]
    : undefined);

  const episodeLabel = stored && item.type === 'tv' && item.season && item.episode && listType !== 'watch_later'
    ? `S${item.season} E${item.episode}${item.episodeName ? ` · ${item.episodeName}` : ''}`
    : null;
  const caption = episodeLabel
    || (progress && `${formatRuntime(Math.max(1, Math.round((progress.duration - progress.time) / 60)))} left`);

  const detailPath = getDetailPath(mediaType, id);
  const watchPath = getWatchPath(mediaType, id, (stored && item.season) || 1, (stored && item.episode) || 1);
  const mainPath = listType === 'continue_watching' ? watchPath : detailPath;
  const onMarkWatched = listType === 'continue_watching' ? () => markWatched(id, mediaType, title) : undefined;
  const onRemoveItem = onRemove && (() => onRemove(id, mediaType));

  const { hovered, rested, hoverProps } = useCardHover();
  const [details, setDetails] = useState<MediaDetails | null>(null);
  const trailer = rested && details && canPlayTrailer() ? getTrailer(details) : undefined;

  useEffect(() => {
    if (!hovered || details) return;
    let active = true;
    // Skips cards the mouse only passes over. Also means a click opens the title without waiting.
    const timer = window.setTimeout(() => {
      getDetails(mediaType, id).then((data) => { if (active) setDetails(data); }).catch(console.error);
    }, 80);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [hovered, details, mediaType, id]);

  const year = getYear(item);
  const rating = !stored && !upcoming && item.vote_average > 0 ? item.vote_average.toFixed(1) : null;
  const listLabel = inList ? 'Remove from My List' : 'Add to My List';

  return (
    <article ref={ref} className={cn('card', fluid && 'card--fluid', hovered && 'is-open')} {...hoverProps}>
      <div className="card__media">
        <Link to={mainPath} className="card__link sheen">
          <CardImage key={art.src} art={art} title={title} />
          {trailer && <TrailerBackdrop videoKey={trailer.key} soundClassName="card__sound" />}
          <span className="card__shade" />
          {/* Everything here is known up front, so it appears together with the buttons. The link already has the title as its name. */}
          <span className="card__info" aria-hidden>
            <span className="card__name">{title}</span>
            <span className="card__meta">
              {upcoming && <span>Upcoming</span>}
              {year && <span>{year}</span>}
              {rating && <span className="flex items-center gap-1"><Star size={10} fill="currentColor" />{rating}</span>}
            </span>
          </span>
          {progress && <ProgressBar {...progress} />}
        </Link>

        {label && <div className="card__badge">{label}</div>}

        <div className={cn('card__actions', (onMarkWatched || onRemove) && 'card__actions--touch')}>
          {mainPath === watchPath && (
            <Link to={detailPath} className="card__action-btn card__action-btn--extra" title="More info" aria-label={`More info about ${title}`}>
              <Info />
            </Link>
          )}
          <button
            type="button"
            className={cn('card__action-btn card__action-btn--extra', inList && 'active')}
            onClick={toggle}
            title={listLabel}
            aria-label={inList ? `Remove ${title} from My List` : `Add ${title} to My List`}
          >
            {inList ? <Check /> : <Plus />}
          </button>
          {onMarkWatched && (
            <button
              type="button"
              className="card__action-btn"
              onClick={onMarkWatched}
              title={mediaType === 'tv' ? 'Mark whole series as watched' : 'Mark as watched'}
              aria-label={mediaType === 'tv' ? `Mark all of ${title} as watched` : `Mark ${title} as watched`}
            >
              <CheckCheck />
            </button>
          )}
          {onRemoveItem && (
            <button type="button" className="card__action-btn" onClick={onRemoveItem} title="Remove from this row" aria-label={`Remove ${title} from this row`}>
              <X />
            </button>
          )}
        </div>

        {!upcoming && (
          <Link to={watchPath} className="card__play" title="Play" aria-label={`Play ${title}`}>
            <Play fill="currentColor" className="translate-x-px" />
          </Link>
        )}
      </div>

      {caption && <p className="card__caption">{caption}</p>}
    </article>
  );
}
