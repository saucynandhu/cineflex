import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus, Check, CheckCheck, Calendar } from 'lucide-react';
import CastList from '../components/detail/CastList';
import EpisodeList from '../components/detail/EpisodeList';
import SimilarGrid, { CollectionGrid, SECTION_TITLE } from '../components/detail/SimilarGrid';
import TrailerBackdrop, { canPlayTrailer } from '../components/detail/TrailerBackdrop';
import Trailers, { VideoDialog } from '../components/detail/Trailers';
import ErrorMessage from '../components/ErrorMessage';
import Facts from '../components/Facts';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useListToggle } from '../hooks/useListToggle';
import { useMarkWatched } from '../hooks/useMarkWatched';
import { useUserLists } from '../hooks/useUserLists';
import { MediaType, getAgeRating, getTitle, getTrailer, getVideos, getWatchPath } from '../lib/media';
import * as tmdb from '../lib/tmdb';
import { getImageUrl } from '../lib/tmdb';
import { formatDate, isUpcoming, parseDate } from '../lib/utils';
import { getResumeTime, progressKey, useProgressStore } from '../store/useProgressStore';
import { MediaDetails, Video } from '../types/tmdb';

interface DetailProps {
  type: MediaType;
  id: string;
}

/** Contents of a title's page. Render with a key, so nothing carries over between titles. */
export default function Detail({ type, id }: DetailProps) {
  const [data, setData] = useState<MediaDetails | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const activeRef = useRef(true);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [details, artwork] = await Promise.all([tmdb.getDetails(type, id), tmdb.getArtwork(type, id)]);
      if (!activeRef.current) return;
      setLogo(artwork.logo ? getImageUrl(artwork.logo, 'w500') : null);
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
      <div className="flex min-h-[70vh] items-center justify-center">
        <ErrorMessage message="This title didn't load. Check your connection and try again." onRetry={load} />
      </div>
    );
  }
  return data ? <DetailView type={type} id={id} data={data} logo={logo} /> : <DetailSkeleton />;
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading title">
      <div className="aspect-video animate-pulse bg-[#232323]" />
      <div className="space-y-4 px-4 py-8 md:px-12">
        <div className="h-4 w-56 animate-pulse rounded bg-white/10" />
        <div className="h-20 w-full max-w-xl animate-pulse rounded bg-white/[0.07]" />
      </div>
    </div>
  );
}

/** Comma-separated links or words after a grey label. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <p className="text-sm leading-relaxed"><span className="text-[#777]">{label}: </span>{children}</p>;
}

function People({ people }: { people: { id: number; name: string }[] }) {
  return people.map((person, i) => (
    <span key={person.id}>{i > 0 && ', '}<Link to={`/person/${person.id}`} className="hover:underline">{person.name}</Link></span>
  ));
}

function DetailView({ type, id, data, logo }: DetailProps & { data: MediaDetails; logo: string | null }) {
  const isTv = type === 'tv';
  const title = getTitle(data);
  const [logoFailed, setLogoFailed] = useState(false);
  const [trailerAllowed] = useState(canPlayTrailer);
  const [video, setVideo] = useState<Video | null>(null);
  const { inList, toggle } = useListToggle(data, type);
  const markWatched = useMarkWatched();
  const { continueWatching } = useUserLists();
  useDocumentTitle(title, true);

  const releaseDate = data.release_date || data.first_air_date;
  const upcoming = isUpcoming(releaseDate);
  const seasons = (data.seasons || []).filter((season) => season.season_number > 0);
  const current = continueWatching.find((item) => item.type === type && Number(item.tmdbId) === data.id);
  const season = current?.season || (seasons[0]?.season_number ?? 1);
  const episode = current?.episode || 1;
  const saved = useProgressStore((state) => state.progress[progressKey(type, data.id, season, episode)]);
  const resumeTime = current && getResumeTime(type, saved);

  const trailer = getTrailer(data);
  const similar = data.recommendations?.results?.length ? data.recommendations.results : data.similar?.results || [];
  const cast = data.credits?.cast || [];
  const makers = isTv ? data.created_by || [] : (data.credits?.crew || []).filter((person) => person.job === 'Director');
  const makersLabel = isTv ? (makers.length > 1 ? 'Creators' : 'Creator') : (makers.length > 1 ? 'Directors' : 'Director');
  const age = getAgeRating(data);

  const genres = data.genres?.map((genre, i) => (
    <span key={genre.id}>{i > 0 && ', '}<Link to={`/${isTv ? 'tv' : 'movies'}?genre=${genre.id}`} className="hover:underline">{genre.name}</Link></span>
  ));

  return (
    <div className="pb-14">
      <div className="relative aspect-[4/3] sm:aspect-video">
        {data.backdrop_path && (
          <img
            src={getImageUrl(data.backdrop_path, 'w1280')}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-top"
          />
        )}
        {trailer && trailerAllowed && <TrailerBackdrop videoKey={trailer.key} paused={!!video} soundClassName="bottom-[8%] right-12" />}
        <div className="pointer-events-none absolute inset-x-0 -bottom-px top-0 bg-[linear-gradient(to_top,#181818_2%,transparent_55%)]" />

        <div className="absolute inset-x-4 bottom-[5%] z-10 md:inset-x-12">
          <h1 className="max-w-[75%] md:max-w-[45%]">
            {logo && !logoFailed ? (
              <img src={logo} alt={title} onError={() => setLogoFailed(true)} className="max-h-[90px] max-w-full object-contain object-left-bottom drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)] md:max-h-[150px]" />
            ) : (
              <span className="block text-balance font-cinematic text-4xl leading-none drop-shadow-2xl md:text-5xl">{title}</span>
            )}
          </h1>

          {saved && resumeTime !== undefined && (
            <div className="mt-4 flex max-w-sm items-center gap-3 text-xs text-white/75">
              <span className="h-[3px] flex-1 bg-white/30"><span className="block h-full bg-[#E50914]" style={{ width: `${Math.min(100, saved.time / saved.duration * 100)}%` }} /></span>
              {Math.round(saved.time / 60)} of {Math.round(saved.duration / 60)}m
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {upcoming ? (
              <span className="btn border border-white/20 bg-black/50">
                <Calendar size={20} aria-hidden />
                <span>{formatDate(releaseDate)}<Countdown date={releaseDate!} /></span>
              </span>
            ) : (
              <Link to={getWatchPath(type, id, season, episode)} className="btn btn-primary">
                <Play size={22} fill="currentColor" />
                {!current ? 'Play' : isTv ? `Resume S${season} E${episode}` : 'Resume'}
              </Link>
            )}
            <button type="button" onClick={toggle} className="btn-round" title={inList ? 'Remove from My List' : 'Add to My List'} aria-label={inList ? 'Remove from My List' : 'Add to My List'}>
              {inList ? <Check size={20} /> : <Plus size={20} />}
            </button>
            {current && (
              <button type="button" onClick={() => markWatched(data.id, type, title)} className="btn-round" title={isTv ? 'Mark series as watched' : 'Mark as watched'} aria-label={isTv ? 'Mark series as watched' : 'Mark as watched'}>
                <CheckCheck size={20} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 md:px-12">
        <div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-[2fr_1fr]">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Facts data={data} type={type} className="text-base" />
              {!isTv && !upcoming && !!data.runtime && <EndsAt minutes={data.runtime - (resumeTime || 0) / 60} />}
            </div>
            {data.overview && <p className="mt-4 text-sm leading-relaxed md:text-base">{data.overview}</p>}
          </div>
          <div className="space-y-2">
            {cast.length > 0 && <Fact label="Cast"><People people={cast.slice(0, 4)} /></Fact>}
            {data.genres?.length > 0 && <Fact label="Genres">{genres}</Fact>}
            {makers.length > 0 && <Fact label={makersLabel}><People people={makers} /></Fact>}
          </div>
        </div>

        {isTv && <EpisodeList tvId={id} seasons={seasons} initialSeason={season} currentEpisode={current ? episode : undefined} fallbackImage={data.backdrop_path} />}
        {data.belongs_to_collection && <CollectionGrid collectionId={data.belongs_to_collection.id} currentId={data.id} />}
        <SimilarGrid title="More Like This" items={similar} type={type} />
        <Trailers videos={getVideos(data)} onPlay={setVideo} />
        <CastList cast={cast} />

        <section>
          <h2 className={SECTION_TITLE}>About <span className="font-black">{title}</span></h2>
          <div className="space-y-1.5">
            {makers.length > 0 && <Fact label={makersLabel}><People people={makers} /></Fact>}
            {data.genres?.length > 0 && <Fact label="Genres">{genres}</Fact>}
            {releaseDate && <Fact label={isTv ? 'First aired' : 'Released'}>{formatDate(releaseDate)}</Fact>}
            {data.status && <Fact label="Status">{data.status}</Fact>}
            {age && <Fact label="Age rating"><span className="border border-white/40 px-1.5 text-xs">{age}</span></Fact>}
          </div>
        </section>
      </div>

      {video && <VideoDialog video={video} onClose={() => setVideo(null)} />}
    </div>
  );
}

/** When the movie would be over if started now. */
function EndsAt({ minutes }: { minutes: number }) {
  useEveryMinute();
  const end = new Date(Date.now() + minutes * 60_000);
  return <span className="text-sm text-white/60">Ends at {end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>;
}

function useEveryMinute() {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(timer);
  }, []);
}

/** " · in 12 days", refreshed every minute. */
function Countdown({ date }: { date: string }) {
  useEveryMinute();

  const release = parseDate(date);
  const days = release ? Math.ceil((release.getTime() - Date.now()) / 86_400_000) : 0;
  if (days < 1) return null;
  return <> · in {days} {days === 1 ? 'day' : 'days'}</>;
}
