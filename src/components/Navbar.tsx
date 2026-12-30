import { useState, useEffect, useRef, FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Search, Menu, X, Shuffle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import { getTrending, searchTitles, getImageUrl } from '../lib/tmdb';
import { getDetailPath, getMediaType, getTitle, getYear } from '../lib/media';
import { useToastStore } from '../store/useToastStore';
import { MediaBase } from '../types/tmdb';

const NAV_LINKS = [
  { name: 'Home', path: '/' },
  { name: 'TV Shows', path: '/tv' },
  { name: 'Movies', path: '/movies' },
  { name: 'My List', path: '/my-list' },
  { name: 'Donate', path: '/donate' },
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
          'flex h-10 items-center rounded border transition-[width,background-color,border-color] duration-300',
          open ? 'w-40 lg:w-60 xl:w-72 border-white/50 bg-black/80 focus-within:border-white' : 'w-10 border-transparent'
        )}
      >
        <button
          type={open && term ? 'submit' : 'button'}
          onClick={() => { if (!term) setOpen(!open); }}
          className="flex h-10 w-10 flex-none items-center justify-center"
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
            <button type="button" onClick={close} className="flex h-10 w-10 flex-none items-center justify-center text-white/60 hover:text-white" aria-label="Close search">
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

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSurprising, setIsSurprising] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const showToast = useToastStore((state) => state.show);
  const onSearchPage = pathname === '/search';

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      menuButtonRef.current?.focus({ preventScroll: true });
    };
  }, [menuOpen]);

  const handleSurprise = async () => {
    setIsSurprising(true);
    try {
      const results = await getTrending('all', 'week');
      const pick = results[Math.floor(Math.random() * results.length)];
      if (pick) navigate(getDetailPath(getMediaType(pick), pick.id));
      setMenuOpen(false);
    } catch (err) {
      console.error('Failed to pick a title:', err);
      showToast("Couldn't pick a title. Try again.");
    } finally {
      setIsSurprising(false);
    }
  };

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between gap-4 px-4 transition-colors duration-300 md:px-12',
          isScrolled
            ? 'bg-[#141414]/95 shadow-[0_4px_30px_rgba(0,0,0,0.5)] backdrop-blur-md'
            : 'bg-gradient-to-b from-black/80 to-transparent'
        )}
      >
        <div className="flex items-center gap-6 lg:gap-10">
          <Link to="/" className="text-2xl font-black uppercase tracking-tighter text-[#E50914]" aria-label="Cineflex home">
            Cineflex
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-4 md:flex lg:gap-6">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end
                className={({ isActive }) => cn(
                  'whitespace-nowrap text-sm transition-colors hover:text-white',
                  isActive ? 'font-bold text-white' : 'text-white/75'
                )}
              >
                {link.name}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1 md:gap-3">
          {!onSearchPage && <NavSearch />}
          <button
            type="button"
            onClick={handleSurprise}
            disabled={isSurprising}
            aria-label="Surprise Me"
            title="Open a random trending title"
            className="hidden h-9 items-center gap-2 whitespace-nowrap rounded-full border border-white/30 px-2.5 lg:px-4 text-sm font-semibold transition-colors hover:border-white hover:bg-white hover:text-black disabled:opacity-50 md:inline-flex"
          >
            <Shuffle size={15} /> <span className="hidden lg:inline">Surprise Me</span>
          </button>
          {!onSearchPage && (
            <Link to="/search" className="flex h-11 w-11 items-center justify-center md:hidden" aria-label="Search">
              <Search size={22} />
            </Link>
          )}
          <button
            ref={menuButtonRef}
            type="button"
            className="-mr-2 flex h-11 w-11 items-center justify-center md:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <Menu size={24} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.25, ease: 'easeOut' }}
            className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-[#141414] px-4 pb-8 md:hidden"
          >
            <div className="flex h-16 flex-none items-center justify-between">
              <span className="text-2xl font-black uppercase tracking-tighter text-[#E50914]">Cineflex</span>
              <button ref={closeRef} type="button" onClick={() => setMenuOpen(false)} className="-mr-2 flex h-11 w-11 items-center justify-center" aria-label="Close menu">
                <X size={26} />
              </button>
            </div>
            <nav aria-label="Main" className="mt-4 flex flex-col">
              {[...NAV_LINKS, { name: 'About ads', path: '/ads' }].map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  end
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => cn(
                    'border-l-4 py-3.5 pl-4 text-xl transition-colors',
                    isActive ? 'border-[#E50914] font-bold text-white' : 'border-transparent text-white/75'
                  )}
                >
                  {link.name}
                </NavLink>
              ))}
            </nav>
            <button type="button" onClick={handleSurprise} disabled={isSurprising} className="btn btn-primary mt-8 w-full disabled:opacity-50">
              <Shuffle size={18} /> Surprise Me
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
