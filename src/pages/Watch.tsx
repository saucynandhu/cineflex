import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, ListVideo } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as tmdb from '../lib/tmdb';
import { getDetailPath, getTitle, getWatchPath, getYear } from '../lib/media';
import { SourceId, getEmbedUrl, loadSource, rememberTitleSource, savePreferredSource } from '../lib/sources';
import { isUpcoming } from '../lib/utils';
import EpisodePicker from '../components/EpisodePicker';
import SourceSwitcher from '../components/SourceSwitcher';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePlayerProgress } from '../hooks/usePlayerProgress';
import { useSeasonEpisodes } from '../hooks/useSeasonEpisodes';
import { useUserLists } from '../hooks/useUserLists';
import { getResumeTime, progressKey, useProgressStore } from '../store/useProgressStore';
import { ContinueWatchingItem } from '../store/useUserListsStore';
import { MediaDetails } from '../types/tmdb';

/** Some players never report that they loaded, so don't cover them for longer than this. */
const LOADING_COVER_MS = 2500;

const BAR_BUTTON = 'flex h-10 items-center gap-1.5 rounded px-3 text-sm font-semibold transition-colors hover:bg-white/15 disabled:pointer-events-none disabled:opacity-30';

export default function Watch({ type }: { type: 'movie' | 'tv' }) {
  const { id = '', season: seasonParam, episode: episodeParam } = useParams();
  const season = Number(seasonParam) || 1;
  const episode = Number(episodeParam) || 1;
  const isTv = type === 'tv';

  const navigate = useNavigate();
  // Each season and movie keeps its own source, so a pick only counts for the one it was made on.
  const sourceKey = `${type}-${id}-${season}`;
  const [picked, setPicked] = useState<{ key: string; source: SourceId } | null>(null);
  const savedSource = useMemo(() => loadSource(type, id, season), [type, id, season]);
  const source = picked?.key === sourceKey ? picked.source : savedSource;
  const [media, setMedia] = useState<MediaDetails | null>(null);
  const [covered, setCovered] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const closePicker = useCallback(() => setPickerOpen(false), []);

  const iframeRef = useRef<HTMLIFrameElement>(null);

  const { addToContinueWatching, addToWatched, updateContinueWatching, finishTitle } = useUserLists();
  const { episodes } = useSeasonEpisodes(isTv ? id : undefined, isTv ? season : null);
  const episodeName = episodes?.find((item) => item.episode_number === episode)?.name;
  const entryRef = useRef<ContinueWatchingItem | null>(null);
  const episodeNameRef = useRef(episodeName);
  episodeNameRef.current = episodeName;
  // What the iframe loads. Worked out once per video: following the saved position live would
  // keep reloading it. When the player changes episode by itself, the running iframe is kept.
  const loadCount = useRef(0);
  const keptPlayer = useRef<{ videoKey: string; player: { key: number; url: string } } | null>(null);
  const player = useMemo(() => {
    const videoKey = `${source}-${progressKey(type, id, season, episode)}`;
    if (keptPlayer.current?.videoKey === videoKey) return keptPlayer.current.player;
    keptPlayer.current = null;
    const saved = useProgressStore.getState().progress[progressKey(type, id, season, episode)];
    return { key: ++loadCount.current, url: getEmbedUrl(source, type, id, season, episode, getResumeTime(type, saved)) };
  }, [source, type, id, season, episode]);

  const title = media ? getTitle(media) : undefined;
  useDocumentTitle(title && (isTv ? `${title} S${season} E${episode}` : title));

  // The player only needs the id, so it starts without waiting for this.
  useEffect(() => {
    let active = true;
    entryRef.current = null;
    Promise.all([
      tmdb.getDetails(type, id),
      tmdb.getExternalIds(type, id).catch(() => null),
    ]).then(([details, externalIds]) => {
      if (!active) return;
      setMedia(details);
      const entry = {
        id: details.id,
        tmdbId: details.id,
        imdbId: externalIds?.imdb_id || undefined,
        type,
        title: getTitle(details),
        posterPath: details.poster_path,
        backdropPath: details.backdrop_path,
        year: getYear(details),
        addedAt: Date.now(),
        watchedAt: Date.now(),
        season: isTv ? season : undefined,
        episode: isTv ? episode : undefined,
      };
      entryRef.current = entry;
      addToWatched(entry);
      // The name may already be known, and the effect below only runs when it changes.
      addToContinueWatching({ ...entry, episodeName: episodeNameRef.current });
    }).catch((err) => console.error('Failed to load title info:', err));
    return () => { active = false; };
  }, [id, type, isTv, season, episode, addToContinueWatching, addToWatched]);

  useEffect(() => {
    if (isTv && media && episodeName) updateContinueWatching(media.id, 'tv', season, episode, episodeName);
  }, [isTv, media, season, episode, episodeName, updateContinueWatching]);

  useEffect(() => {
    setCovered(true);
    const timer = setTimeout(() => setCovered(false), LOADING_COVER_MS);
    return () => clearTimeout(timer);
  }, [player.key]);

  useEffect(() => rememberTitleSource(source, type, id, season), [source, type, id, season]);

  const changeSource = (next: SourceId) => {
    setPicked({ key: sourceKey, source: next });
    savePreferredSource(next);
  };

  // Episode changes replace the history entry, so Back leaves the player.
  const goTo = (s: number, e: number) => navigate(getWatchPath('tv', id, s, e), { replace: true });

  const seasons = (media?.seasons || []).filter((item) => item.season_number > 0);
  const previousSeason = seasons.find((item) => item.season_number === season - 1);
  const nextSeason = seasons.find((item) => item.season_number === season + 1);
  const nextEpisode = episodes?.find((item) => item.episode_number > episode);

  // Unknown until the episode list arrives; never offer one that hasn't aired.
  const nextTarget = !episodes ? null
    : nextEpisode
      ? (isUpcoming(nextEpisode.air_date) ? null : { season, episode: nextEpisode.episode_number, name: nextEpisode.name })
      : nextSeason?.episode_count && nextSeason.air_date && !isUpcoming(nextSeason.air_date)
        ? { season: nextSeason.season_number, episode: 1, name: '' }
        : null;
  const next = nextTarget && (() => goTo(nextTarget.season, nextTarget.episode));

  // Once finished, Continue Watching moves on to the next episode, or the title moves to Watch Again.
  usePlayerProgress(iframeRef, { type, id, season, episode }, {
    onFinished: () => {
      if (nextTarget) updateContinueWatching(Number(id), 'tv', nextTarget.season, nextTarget.episode, nextTarget.name);
      else if (!isTv || (episodes && media)) finishTitle(Number(id), type);
    },
    onRewound: () => {
      if (entryRef.current) addToContinueWatching({ ...entryRef.current, episodeName });
    },
    onEpisodeChange: (newSeason, newEpisode) => {
      keptPlayer.current = { videoKey: `${source}-${progressKey('tv', id, newSeason, newEpisode)}`, player };
      // A new season could have another source saved, which would replace the running player.
      rememberTitleSource(source, 'tv', id, newSeason);
      goTo(newSeason, newEpisode);
    },
  });

  const previous = episode > 1
    ? () => goTo(season, episode - 1)
    : previousSeason?.episode_count
      ? () => goTo(previousSeason.season_number, previousSeason.episode_count)
      : null;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-black">
      <div className="flex h-14 flex-none items-center justify-between gap-3 px-2 sm:px-4">
        <Link to={getDetailPath(type, id)} replace className={BAR_BUTTON} aria-label="Back to details">
          <ArrowLeft size={20} />
          <span className="hidden sm:inline">Back to details</span>
        </Link>
        <div className="flex items-center gap-2">
          <SourceSwitcher activeSource={source} onSourceChange={changeSource} />
          <Link to="/ads" className="whitespace-nowrap px-2 py-2 text-sm text-white/60 underline-offset-4 hover:text-white hover:underline">
            Why ads?
          </Link>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        {/* Keyed: changing an iframe's src would add browser history entries, and going back to an
            episode the player has moved on from needs a reload even though the address is the same */}
        {/* The * matters: sources redirect to other domains, which lose fullscreen without it */}
        <iframe
          key={player.key}
          ref={iframeRef}
          src={player.url}
          className="h-full w-full border-none"
          allowFullScreen
          allow="autoplay *; encrypted-media *; fullscreen *; picture-in-picture *"
          title={title ? `${title} player` : 'Video player'}
          onLoad={() => setCovered(false)}
        />
        {covered && (
          <div role="status" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-black">
            <div className="h-11 w-11 animate-spin rounded-full border-4 border-white/15 border-t-[#E50914]" />
            <p className="text-sm text-white/60">Loading player</p>
          </div>
        )}
        <AnimatePresence>
          {pickerOpen && (
            <EpisodePicker tvId={id} seasons={seasons} season={season} episode={episode} onClose={closePicker} />
          )}
        </AnimatePresence>
      </div>

      {isTv && (
        <div className="grid h-14 flex-none grid-cols-[auto_1fr_auto] items-center gap-2 px-2 sm:px-4">
          <button type="button" onClick={previous ?? undefined} disabled={!previous} className={BAR_BUTTON} aria-label="Previous episode">
            <ChevronLeft size={20} />
            <span className="hidden sm:inline">Previous</span>
          </button>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className={`${BAR_BUTTON} min-w-0 justify-self-center`}
            aria-haspopup="dialog"
            aria-label={`Choose episode. Now on season ${season}, episode ${episode}`}
          >
            <ListVideo size={18} className="flex-none" />
            <span className="truncate">S{season} E{episode}{episodeName && ` · ${episodeName}`}</span>
          </button>
          <button type="button" onClick={next ?? undefined} disabled={!next} className={BAR_BUTTON} aria-label="Next episode">
            <span className="hidden sm:inline">Next</span>
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
