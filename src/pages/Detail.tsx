import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play, Plus, Star, Check, CheckCheck, Calendar } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import * as tmdb from '../lib/tmdb';
import { getImageUrl } from '../lib/tmdb';
import { getTitle, getWatchPath, getYear } from '../lib/media';
import { cn, formatDate, formatRuntime, isUpcoming, parseDate } from '../lib/utils';
import DetailsTab, { CollectionRow } from '../components/detail/DetailsTab';
import EpisodeList from '../components/detail/EpisodeList';
import TrailerBackdrop, { canPlayTrailer } from '../components/detail/TrailerBackdrop';
import ErrorMessage from '../components/ErrorMessage';
import MediaCard from '../components/MediaCard';
import { GRID_CLASS } from '../components/MediaGrid';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useListToggle } from '../hooks/useListToggle';
import { useMarkWatched } from '../hooks/useMarkWatched';
import { useUserLists } from '../hooks/useUserLists';
import { DetailTab, MediaDetails } from '../types/tmdb';

interface LogoImage {
  iso_639_1: string | null;
  file_path: string;
}

type MediaType = 'movie' | 'tv';

const TAB_LABELS: Record<DetailTab, string> = {
  episodes: 'Episodes',
  more: 'More Like This',
  details: 'Cast & Details',
};

export default function Detail({ type }: { type: MediaType }) {
  const { id = '' } = useParams();
  // Keyed so nothing (logo, trailer, season, tab) carries over between titles.
  return <DetailLoader key={`${type}-${id}`} type={type} id={id} />;
}

function DetailLoader({ type, id }: { type: MediaType; id: string }) {
  const [data, setData] = useState<MediaDetails | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const activeRef = useRef(true);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [details, images] = await Promise.all([
        tmdb.getDetails(type, id),
        // The logo is optional; the title is shown as text without it.
        tmdb.getImages(type, id).catch(() => null),
      ]);
      if (!activeRef.current) return;
      const logos: LogoImage[] = images?.logos || [];
      const best = logos.find((item) => item.iso_639_1 === 'en') || logos[0];
      setLogo(best ? getImageUrl(best.file_path, 'w500') : null);
      setData(details);
    } catch (err) {
      console.error('Failed to load title:', err);
      if (activeRef.current) setFailed(true);
    }
  }, [type, id]);

  useEffect(() => {
    activeRef.current = true;
    load();
    return () => { activeRef.current = false; };
  }, [load]);

  if (failed) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <ErrorMessage message="This title didn't load. Check your connection and try again." onRetry={load} />
      </div>
    );
  }
  return data ? <DetailView type={type} id={id} data={data} logo={logo} /> : <DetailSkeleton />;
}

function DetailSkeleton() {
  return (
    <div className="flex min-h-[85svh] flex-col justify-end gap-5 bg-gradient-to-t from-[#141414] to-white/[0.05] px-4 pb-24 md:px-12" role="status" aria-label="Loading title">
      <div className="h-16 w-3/4 max-w-md animate-pulse rounded bg-white/10" />
      <div className="h-4 w-56 animate-pulse rounded bg-white/10" />
      <div className="h-16 w-full max-w-xl animate-pulse rounded bg-white/[0.07]" />
      <div className="flex gap-3">
        <div className="h-[52px] w-36 animate-pulse rounded bg-white/15" />
        <div className="h-[52px] w-36 animate-pulse rounded bg-white/10" />
      </div>
    </div>
  );
}

interface DetailViewProps {
  type: MediaType;
  id: string;
  data: MediaDetails;
  logo: string | null;
}

function DetailView({ type, id, data, logo }: DetailViewProps) {
  const isTv = type === 'tv';
  const title = getTitle(data);
  const [tab, setTab] = useState<DetailTab>(isTv ? 'episodes' : 'more');
  const [expanded, setExpanded] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [trailerAllowed] = useState(canPlayTrailer);
  const { inList, toggle } = useListToggle(data, type);
  const markWatched = useMarkWatched();
  const { continueWatching } = useUserLists();
  useDocumentTitle(title);

  const { scrollY } = useScroll();
  const dim = useTransform(scrollY, [100, 700], [0, 0.75]);

  const releaseDate = data.release_date || data.first_air_date;
  const upcoming = isUpcoming(releaseDate);
  const seasons = (data.seasons || []).filter((season) => season.season_number > 0);
  const progress = continueWatching.find((item) => item.type === type && Number(item.tmdbId) === data.id);
  const firstSeason = seasons[0]?.season_number ?? 1;
  const season = progress?.season || firstSeason;

  const trailers = (data.videos?.results || []).filter((video) => video.site === 'YouTube' && video.type === 'Trailer');
  const trailer = trailers.find((video) => video.official) || trailers[0];

  const similar = data.recommendations?.results?.length ? data.recommendations.results : data.similar?.results || [];
  const seasonCount = data.number_of_seasons || 0;
  const facts = [
    getYear(data),
    isTv ? seasonCount > 0 && `${seasonCount} ${seasonCount === 1 ? 'season' : 'seasons'}` : formatRuntime(data.runtime),
    data.genres?.slice(0, 3).map((genre) => genre.name).join(', '),
  ].filter(Boolean);

  const tabs: DetailTab[] = isTv ? ['episodes', 'more', 'details'] : ['more', 'details'];
  const longOverview = data.overview.length > 180;

  return (
    <div className="pb-20">
      <section className="relative flex min-h-[78svh] flex-col justify-end overflow-hidden px-4 pb-10 pt-24 md:min-h-[88svh] md:px-12 md:pb-14">
        <div className="absolute inset-0">
          {data.backdrop_path && (
            <motion.img
              src={getImageUrl(data.backdrop_path, 'w1280')}
              srcSet={`${getImageUrl(data.backdrop_path, 'w1280')} 1280w, ${getImageUrl(data.backdrop_path, 'original')} 3840w`}
              sizes="100vw"
              alt=""
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="h-[calc(100%-2px)] w-full object-cover object-[center_20%]"
            />
          )}
          {trailer && trailerAllowed && <TrailerBackdrop videoKey={trailer.key} />}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/25 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,#141414_0%,rgba(20,20,20,0.7)_30%,transparent_70%)]" />
          <motion.div style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-[#141414]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="relative z-10 max-w-2xl"
        >
          <h1>
            {logo && !logoFailed ? (
              <img
                src={logo}
                alt={title}
                onError={() => setLogoFailed(true)}
                className="max-h-[110px] max-w-[260px] object-contain object-left-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)] md:max-h-[190px] md:max-w-[440px]"
              />
            ) : (
              <span className="block text-balance font-cinematic text-5xl leading-none drop-shadow-2xl md:text-7xl">{title}</span>
            )}
          </h1>

          <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-white/90 md:text-base">
            {data.vote_average > 0 && !upcoming && (
              <span className="flex items-center gap-1 text-[#46d369]">
                <Star size={15} fill="currentColor" aria-hidden />
                <span className="sr-only">Rated </span>{data.vote_average.toFixed(1)}
              </span>
            )}
            {facts.map((fact, i) => (
              <span key={i}>
                {(i > 0 || (data.vote_average > 0 && !upcoming)) && <span className="mr-2 text-white/40" aria-hidden>•</span>}
                {fact}
              </span>
            ))}
          </p>

          {data.overview && (
            <>
              <p className={cn('mt-4 max-w-xl text-sm leading-relaxed text-white/90 md:text-lg', !expanded && 'line-clamp-3')}>
                {data.overview}
              </p>
              {longOverview && (
                <button
                  type="button"
                  onClick={() => setExpanded(!expanded)}
                  aria-expanded={expanded}
                  className="mt-1 py-1 text-sm font-bold text-white/70 transition-colors hover:text-white"
                >
                  {expanded ? 'Show less' : 'Read more'}
                </button>
              )}
            </>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {upcoming ? (
              <span className="btn border border-white/20 bg-black/50">
                <Calendar size={20} aria-hidden />
                <span>{formatDate(releaseDate)}<Countdown date={releaseDate!} /></span>
              </span>
            ) : (
              <Link to={getWatchPath(type, id, season, progress?.episode || 1)} className="btn btn-primary">
                <Play size={22} fill="currentColor" />
                {!progress ? 'Play' : isTv ? `Resume S${season} E${progress.episode || 1}` : 'Resume'}
              </Link>
            )}
            <button type="button" onClick={toggle} aria-pressed={inList} className="btn btn-secondary">
              {inList ? <Check size={22} /> : <Plus size={22} />} My List
            </button>
            {progress && (
              <button type="button" onClick={() => markWatched(data.id, type, title)} className="btn btn-secondary">
                <CheckCheck size={22} /> {isTv ? 'Mark series as watched' : 'Mark as watched'}
              </button>
            )}
          </div>
        </motion.div>
      </section>

      <div className="px-4 md:px-12">
        <div role="tablist" className="no-scrollbar mb-8 flex gap-6 overflow-x-auto border-b border-white/15 md:gap-8">
          {tabs.map((item) => (
            <button
              type="button"
              role="tab"
              key={item}
              id={`tab-${item}`}
              aria-controls="detail-panel"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
              className="tab"
            >
              {TAB_LABELS[item]}
            </button>
          ))}
        </div>

        <motion.div
          key={tab}
          id="detail-panel"
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="min-h-[40vh]"
        >
          {tab === 'episodes' && (
            <EpisodeList tvId={id} seasons={seasons} initialSeason={season} fallbackImage={data.backdrop_path} />
          )}
          {tab === 'more' && (similar.length > 0 ? (
            <div className={GRID_CLASS}>
              {similar.slice(0, 20).map((item) => <MediaCard key={item.id} item={item} type={item.media_type || type} fluid />)}
            </div>
          ) : (
            <p className="py-10 text-white/60">No similar titles found.</p>
          ))}
          {tab === 'details' && <DetailsTab data={data} type={type} />}
        </motion.div>
      </div>

      {data.belongs_to_collection && (
        <div className="mt-14">
          <CollectionRow collectionId={data.belongs_to_collection.id} currentId={data.id} />
        </div>
      )}
    </div>
  );
}

/** " · in 12 days", refreshed every minute. */
function Countdown({ date }: { date: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(timer);
  }, []);

  const release = parseDate(date);
  const days = release ? Math.ceil((release.getTime() - Date.now()) / 86_400_000) : 0;
  if (days < 1) return null;
  return <> · in {days} {days === 1 ? 'day' : 'days'}</>;
}
