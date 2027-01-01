import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Info, Play, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import ErrorMessage from './ErrorMessage';
import { useOverlayOpen } from './OverlayContext';
import TrailerBackdrop, { canPlayTrailer } from './detail/TrailerBackdrop';
import { useListToggle } from '../hooks/useListToggle';
import { Artwork, getArtwork, getDetails, getImageUrl } from '../lib/tmdb';
import { MediaType, getAgeRating, getDetailPath, getMediaType, getTitle, getTrailer, getWatchPath } from '../lib/media';
import { cn, isUpcoming } from '../lib/utils';
import { MediaBase, MediaDetails } from '../types/tmdb';

/** One of the first few titles is picked at random, so the banner changes between visits. */
const PICK_FROM = 6;

interface Featured {
  item: MediaBase;
  type: MediaType;
  art: Artwork;
  details: MediaDetails | null;
}

interface HeroSectionProps {
  fetchFn: () => Promise<MediaBase[]>;
  type?: MediaType;
  /** Show a message when loading fails; without it the banner just stays away. */
  reportErrors?: boolean;
}

/** The big banner at the top of a page: one title, with its trailer behind it. */
export default function HeroSection({ fetchFn, type, reportErrors }: HeroSectionProps) {
  const [featured, setFeatured] = useState<Featured | null>(null);
  const [failed, setFailed] = useState(false);
  const fetchRef = useRef(fetchFn);
  fetchRef.current = fetchFn;
  const activeRef = useRef(true);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const titles = (await fetchRef.current())
        .filter((item) => item.backdrop_path && item.overview && !isUpcoming(item.release_date || item.first_air_date))
        .slice(0, PICK_FROM);
      const item = titles[Math.floor(Math.random() * titles.length)];
      if (!item) throw new Error('No title to feature');
      const itemType = getMediaType(item, type);
      const [art, details] = await Promise.all([getArtwork(itemType, item.id), getDetails(itemType, item.id).catch(() => null)]);
      if (activeRef.current) setFeatured({ item, type: itemType, art, details });
    } catch (err) {
      console.error('Failed to load the banner:', err);
      if (activeRef.current) setFailed(true);
    }
  }, [type]);

  useEffect(() => {
    activeRef.current = true;
    load();
    return () => { activeRef.current = false; };
  }, [load]);

  if (failed) {
    return reportErrors ? (
      <div className="flex min-h-[60vh] items-center justify-center pt-20">
        <ErrorMessage message="We couldn't reach the movie database. Check your connection and try again." onRetry={load} />
      </div>
    ) : <div className="h-24" />;
  }
  if (!featured) {
    return (
      <div className="px-4 pt-20 md:p-0" aria-busy="true">
        <div className="aspect-[2/3] max-h-[72svh] w-full animate-pulse rounded-xl bg-[#1f1f1f] md:aspect-auto md:h-[var(--hero-h)] md:max-h-none md:rounded-none" />
      </div>
    );
  }
  return <Banner {...featured} />;
}

function Banner({ item, type, art, details }: Featured) {
  const ref = useRef<HTMLElement>(null);
  const overlayOpen = useOverlayOpen();
  const [trailerAllowed] = useState(canPlayTrailer);
  const [playing, setPlaying] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [logoFailed, setLogoFailed] = useState(false);
  const { inList, toggle } = useListToggle(item, type);
  const title = getTitle(item);
  const trailer = details && getTrailer(details);
  const age = details && getAgeRating(details);
  const logo = !logoFailed && art.logo;
  // The buttons would cover a title printed on the poster, so a plain one with the logo on top is better.
  const poster = (logo && art.plainPoster) || item.poster_path;
  const posterHasTitle = !!poster && poster === item.poster_path && poster !== art.plainPoster;

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: '-30% 0px 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const heading = (
    <h1 className={cn('origin-bottom-left transition-transform duration-1000', playing && 'md:scale-[0.8]')}>
      {logo ? (
        <img
          src={getImageUrl(logo, 'w500')}
          alt={title}
          onError={() => setLogoFailed(true)}
          className="mx-auto max-h-[100px] max-w-[75%] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)] md:mx-0 md:max-h-[min(24vh,11vw)] md:max-w-full md:object-left-bottom"
        />
      ) : (
        <span className="block text-balance text-center font-cinematic text-4xl leading-none drop-shadow-2xl md:text-left md:text-6xl lg:text-7xl">{title}</span>
      )}
    </h1>
  );

  return (
    <section ref={ref} aria-label="Featured" className="relative px-4 pt-20 md:h-[var(--hero-h)] md:p-0">
      {/* Phone: a poster card */}
      <div className="relative aspect-[2/3] max-h-[72svh] w-full overflow-hidden rounded-xl border border-white/15 shadow-[0_10px_40px_rgba(0,0,0,0.6)] md:hidden">
        <img src={getImageUrl(poster || item.backdrop_path, 'w780')} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
        <Link to={getDetailPath(type, item.id)} className="absolute inset-0" aria-label={`About ${title}`} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent px-4 pb-4 pt-28">
          {posterHasTitle ? <h1 className="sr-only">{title}</h1> : heading}
          <p className="mt-3 text-center text-xs font-medium text-white/85">
            {details?.genres.slice(0, 3).map((genre) => genre.name).join(' • ')}
          </p>
          <div className="pointer-events-auto mt-3.5 grid grid-cols-2 gap-2.5">
            <Link to={getWatchPath(type, item.id)} className="btn btn-primary px-0"><Play size={20} fill="currentColor" /> Play</Link>
            <button type="button" onClick={toggle} aria-pressed={inList} className="btn btn-secondary px-0">
              {inList ? <Check size={20} /> : <Plus size={20} />} My List
            </button>
          </div>
        </div>
      </div>

      {/* Wider screens: full-width artwork with the trailer on top */}
      <div className="hidden md:block">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} className="absolute inset-0 overflow-hidden">
          <img
            src={getImageUrl(item.backdrop_path, 'w1280')}
            srcSet={`${getImageUrl(item.backdrop_path, 'w1280')} 1280w, ${getImageUrl(item.backdrop_path, 'original')} 3840w`}
            sizes="100vw"
            alt=""
            className="h-full w-full object-cover object-[center_20%]"
          />
          {trailer && trailerAllowed && !overlayOpen && (
            <TrailerBackdrop videoKey={trailer.key} paused={!onScreen} onPlaying={() => setPlaying(true)} soundClassName="bottom-[25%] right-32 z-30" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(77deg,rgba(0,0,0,0.65),transparent_75%)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[35%] bg-[linear-gradient(to_top,#141414_1%,rgba(20,20,20,0.7)_30%,transparent)]" />
        </motion.div>

        <div className="absolute bottom-[24%] left-12 z-10 w-[42%] min-w-[340px] max-w-[640px]">
          {heading}
          <div className={cn('grid transition-[grid-template-rows,opacity] duration-1000', playing ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr]')}>
            <p className="overflow-hidden text-base leading-snug drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] lg:text-lg">
              <span className="mt-4 line-clamp-3">{item.overview}</span>
            </p>
          </div>
          <div className="mt-5 flex gap-3">
            <Link to={getWatchPath(type, item.id)} className="btn btn-lg btn-primary"><Play size={26} fill="currentColor" /> Play</Link>
            <Link to={getDetailPath(type, item.id)} className="btn btn-lg btn-secondary"><Info size={26} /> More Info</Link>
          </div>
        </div>

        {age && (
          <span className="absolute bottom-[25%] right-0 z-10 border-l-[3px] border-[#dcdcdc] bg-[#333]/60 py-1.5 pl-3 pr-12 text-base" title="Age rating">
            <span className="sr-only">Age rating </span>{age}
          </span>
        )}
      </div>
    </section>
  );
}
