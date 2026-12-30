import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Play, Info } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import ErrorMessage from './ErrorMessage';
import { getImageUrl, getTrending } from '../lib/tmdb';
import { getDetailPath, getMediaType, getTitle, getWatchPath, getYear } from '../lib/media';
import { cn, isUpcoming } from '../lib/utils';
import { MediaBase } from '../types/tmdb';

const SLIDE_MS = 8000;

export default function HeroSection({ genreMap = {} }: { genreMap?: Record<number, string> }) {
  const [slides, setSlides] = useState<MediaBase[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const reducedMotion = useReducedMotion();

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const trending = await getTrending('all', 'week');
      setSlides(trending.filter((item) => item.backdrop_path).slice(0, 5));
    } catch (err) {
      console.error('Failed to load featured titles:', err);
      setFailed(true);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Fetch the next image early so slides never fade into an empty frame.
  useEffect(() => {
    if (slides.length < 2) return;
    new Image().src = getImageUrl(slides[(index + 1) % slides.length].backdrop_path, 'w1280');
  }, [slides, index]);

  useEffect(() => {
    if (slides.length < 2 || paused || reducedMotion) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((index + 1) % slides.length);
    }, SLIDE_MS);
    return () => clearInterval(timer);
  }, [slides, index, paused, reducedMotion]);

  if (failed) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-20">
        <ErrorMessage message="We couldn't reach the movie database. Check your connection and try again." onRetry={load} />
      </div>
    );
  }

  const slide = slides[index];
  if (!slide) return <div className="h-[78svh] animate-pulse bg-white/[0.04] md:h-[85svh]" aria-busy="true" />;

  const type = getMediaType(slide);
  const upcoming = isUpcoming(slide.release_date || slide.first_air_date);
  const genres = (slide.genre_ids || []).map((id) => genreMap[id]).filter(Boolean).slice(0, 3);
  const facts = [getYear(slide), type === 'tv' ? 'Series' : 'Movie', ...genres].filter(Boolean);

  return (
    <section
      aria-label="Featured"
      className="relative h-[78svh] min-h-[480px] w-full overflow-hidden md:h-[85svh]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <AnimatePresence initial={false}>
        <motion.img
          key={slide.id}
          src={getImageUrl(slide.backdrop_path, 'w1280')}
          srcSet={`${getImageUrl(slide.backdrop_path, 'w1280')} 1280w, ${getImageUrl(slide.backdrop_path, 'original')} 3840w`}
          sizes="100vw"
          alt=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.1, ease: 'easeInOut' }}
          className="absolute inset-x-0 top-0 h-[calc(100%-2px)] w-full object-cover object-[center_20%]"
        />
      </AnimatePresence>

      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-transparent" />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,#141414_0%,rgba(20,20,20,0.55)_25%,transparent_60%)]" />

      <motion.div
        key={slide.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.6, ease: 'easeOut' }}
        className="absolute inset-x-4 bottom-20 z-10 max-w-2xl md:inset-x-12 md:bottom-28"
      >
        <h1 className="line-clamp-3 text-balance text-4xl font-black leading-[0.98] tracking-tighter drop-shadow-2xl sm:text-5xl lg:text-7xl">
          {getTitle(slide)}
        </h1>
        <p className="mt-4 flex flex-wrap gap-x-2 text-sm font-semibold text-white/90 md:text-base">
          {facts.map((fact, i) => (
            <span key={fact}>{i > 0 && <span className="mr-2 text-white/40" aria-hidden>•</span>}{fact}</span>
          ))}
        </p>
        <p className="mt-3 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base md:text-lg">
          {slide.overview}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!upcoming && (
            <Link to={getWatchPath(type, slide.id)} className="btn btn-primary">
              <Play size={22} fill="currentColor" /> Play
            </Link>
          )}
          <Link to={getDetailPath(type, slide.id)} className="btn btn-secondary">
            <Info size={22} /> More Info
          </Link>
        </div>
      </motion.div>

      <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 md:bottom-10 md:left-auto md:right-12 md:translate-x-0">
        {slides.map((item, i) => (
          <button
            type="button"
            key={item.id}
            onClick={() => setIndex(i)}
            className="group flex h-8 items-center px-1"
            aria-label={`Show ${getTitle(item)}`}
            aria-current={i === index}
          >
            <span className={cn(
              'block h-[5px] rounded-full transition-all duration-500',
              i === index ? 'w-8 bg-white' : 'w-4 bg-white/35 group-hover:bg-white/70'
            )} />
          </button>
        ))}
      </div>
    </section>
  );
}
