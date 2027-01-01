import { useState, useEffect, useRef, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Search, Shuffle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Dropdown from './Dropdown';
import { useNewEpisodes } from '../hooks/useNewEpisodes';
import { install, useInstalled } from '../lib/install';
import { cn } from '../lib/utils';
import { getTrending, searchTitles, getImageUrl } from '../lib/tmdb';
import { getDetailPath, getMediaType, getTitle, getWatchPath, getYear } from '../lib/media';
import { useToastStore } from '../store/useToastStore';
import { MediaBase } from '../types/tmdb';

const NAV_LINKS = [
  { name: 'Home', path: '/' },
  { name: 'Shows', path: '/tv' },
  { name: 'Movies', path: '/movies' },
  { name: 'Anime', path: '/anime' },
  { name: 'My List', path: '/my-list' },
];

/** Expanding search box with title suggestions. */
function NavSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<MediaBase[] | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const term = query.trim();

  const close = () => {
    setOpen(false);
    setQuery('');
    setShowSuggestions(false);
  };

  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setShowSuggestions(false);
      if (!inputRef.current?.value) setOpen(false);
    };
    // "/" jumps to search, like on most video sites
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== '/' || event.metaKey || event.ctrlKey || target.closest('input, textarea, select')) return;
      event.preventDefault();
      setOpen(true);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    setSuggestions(null);
    if (term.length < 2) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const { results } = await searchTitles(term);
        if (active) setSuggestions(results.slice(0, 6));
      } catch (err) {
        console.error('Failed to load suggestions:', err);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!term) return;
    navigate(`/search?q=${encodeURIComponent(term)}`);
    close();
  };

  return (
    <div
      ref={rootRef}
      className="relative hidden md:block"
      onKeyDown={(event) => { if (event.key === 'Escape') close(); }}
    >
      <form
        onSubmit={submit}
        role="search"
        className={cn(
          'flex h-9 items-center border transition-[width,background-color,border-color] duration-300',
          open ? 'w-40 lg:w-60 xl:w-72 border-white bg-black/80' : 'w-10 border-transparent'
        )}
      >
        <button
          type={open && term ? 'submit' : 'button'}
          onClick={() => { if (!term) setOpen(!open); }}
          className="flex h-9 w-10 flex-none items-center justify-center"
          aria-label="Search"
          aria-expanded={open}
        >
          <Search size={20} />
        </button>
        {open && (
          <>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setShowSuggestions(true); }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Titles or people"
              aria-label="Search titles or people"
              className="w-full min-w-0 bg-transparent text-sm placeholder:text-white/50"
            />
            <button type="button" onClick={close} className="flex h-9 w-10 flex-none items-center justify-center text-white/60 hover:text-white" aria-label="Close search">
              <X size={16} />
            </button>
          </>
        )}
      </form>

      <AnimatePresence>
        {open && showSuggestions && suggestions && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-96 overflow-hidden rounded-md border border-white/10 bg-[#181818] shadow-[0_10px_40px_rgba(0,0,0,0.8)]"
          >
            {suggestions.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-white/60">No matches for "{term}"</p>
            ) : (
              <div className="custom-scrollbar max-h-[70vh] overflow-y-auto py-1">
                {suggestions.map((item) => {
                  const type = getMediaType(item);
                  return (
                    <Link
                      key={`${type}-${item.id}`}
                      to={getDetailPath(type, item.id)}
                      onClick={close}
                      className="flex items-center gap-3 px-3 py-2 transition-colors hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-offset-[-2px]"
                    >
                      <img
                        src={getImageUrl(item.poster_path || item.backdrop_path, 'w92')}
                        alt=""
                        className="h-16 w-11 flex-none rounded-sm bg-white/10 object-cover"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{getTitle(item)}</span>
                        <span className="mt-0.5 block text-xs text-white/60">
                          {[type === 'tv' ? 'Series' : 'Movie', getYear(item)].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                    </Link>
                  );
                })}
                <Link
                  to={`/search?q=${encodeURIComponent(term)}`}
                  onClick={close}
                  className="mt-1 block border-t border-white/10 px-4 py-3 text-center text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-offset-[-2px]"
                >
                  See all results
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Fresh episodes of shows you follow. */
function Notifications() {
  const episodes = useNewEpisodes();
  return (
    <Dropdown
      label={episodes.length ? `New episodes: ${episodes.length}` : 'New episodes'}
      className="w-[min(25rem,calc(100vw-2rem))] max-md:-right-12"
      trigger={(
        <span className="relative">
          <Bell size={21} />
          {episodes.length > 0 && (
            <span className="absolute -right-1.5 -top-1.5 min-w-4 rounded-full bg-[#E50914] px-1 text-center text-[10px] font-bold leading-4">{episodes.length}</span>
          )}
        </span>
      )}
    >
      {(close) => (episodes.length === 0 ? (
        <p className="px-5 py-8 text-center text-white/60">No new episodes. Add shows to My List to hear about them here.</p>
      ) : (
        <ul className="custom-scrollbar max-h-[70vh] divide-y divide-white/10 overflow-y-auto">
          {episodes.map((item) => (
            <li key={item.tmdbId}>
              <Link to={getWatchPath('tv', item.tmdbId, item.season, item.episode)} onClick={close} className="flex items-center gap-4 p-4 text-white/75 transition-colors hover:bg-white/5 hover:text-white">
                <img src={getImageUrl(item.backdropPath || item.posterPath)} alt="" className="aspect-video w-28 flex-none rounded-sm bg-white/10 object-cover" />
                <span className="min-w-0">
                  <span className="block font-semibold text-white">New episode</span>
                  <span className="line-clamp-2">{item.title} S{item.season} E{item.episode}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ))}
    </Dropdown>
  );
}

const MENU_LINKS = [
  { name: 'Watch history', path: '/my-list?tab=history' },
  { name: 'Support Cineflex', path: '/donate' },
  { name: 'About ads', path: '/ads' },
  { name: 'Help & docs', path: '/docs' },
];

function UserMenu({ onSurprise }: { onSurprise: () => void }) {
  const showToast = useToastStore((state) => state.show);
  const installed = useInstalled();
  const item = 'block w-full px-4 py-2 text-left hover:underline underline-offset-2';

  return (
    <Dropdown
      label="Menu"
      className="w-52 py-2"
      trigger={(
        <>
          <svg viewBox="0 0 32 32" className="h-8 w-8 rounded" aria-hidden>
            <rect width="32" height="32" fill="#E50914" />
            <circle cx="10.5" cy="12.5" r="2" fill="white" /><circle cx="21.5" cy="12.5" r="2" fill="white" />
            <path d="M8 19.5c4 4.5 11 4.8 16-1.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </svg>
          <ChevronDown size={14} strokeWidth={3} className="hidden transition-transform group-aria-expanded:rotate-180 md:block" aria-hidden />
        </>
      )}
    >
      {(close) => (
        <>
          <button type="button" className={cn(item, 'flex items-center gap-2 font-semibold')} onClick={() => { close(); onSurprise(); }}>
            <Shuffle size={15} /> Surprise me
          </button>
          <div className="my-2 border-t border-white/15" />
          {MENU_LINKS.map((link) => <Link key={link.path} to={link.path} onClick={close} className={item}>{link.name}</Link>)}
          {!installed && (
            <button
              type="button"
              className={item}
              onClick={async () => {
                close();
                const help = await install();
                if (help) showToast(help);
              }}
            >
              Install app
            </button>
          )}
        </>
      )}
    </Dropdown>
  );
}

/** `pathname` is the page on screen, which can differ from the address while a title is open. */
export default function Navbar({ pathname }: { pathname: string }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const showToast = useToastStore((state) => state.show);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSurprise = async () => {
    try {
      const results = await getTrending('all', 'week');
      const pick = results[Math.floor(Math.random() * results.length)];
      if (pick) navigate(getDetailPath(getMediaType(pick), pick.id));
    } catch (err) {
      console.error('Failed to pick a title:', err);
      showToast("Couldn't pick a title. Try again.");
    }
  };

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between gap-4 px-4 transition-colors duration-500 md:h-[68px] md:px-12',
        isScrolled ? 'bg-[#141414]' : 'bg-gradient-to-b from-black/70 to-transparent'
      )}
    >
      <div className="flex items-center gap-6 lg:gap-11">
        <Link to="/" className="font-cinematic text-[1.7rem] leading-none tracking-normal text-[#E50914]" aria-label="Cineflex home">
          Cineflex
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-4 md:flex lg:gap-5">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              aria-current={link.path === pathname ? 'page' : undefined}
              className={cn(
                'whitespace-nowrap text-sm transition-colors duration-300',
                link.path === pathname ? 'font-bold text-white' : 'text-[#e5e5e5] hover:text-[#b3b3b3]'
              )}
            >
              {link.name}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        {pathname !== '/search' && <NavSearch />}
        <Notifications />
        <UserMenu onSurprise={handleSurprise} />
      </div>
    </header>
  );
}
