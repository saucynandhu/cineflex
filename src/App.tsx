/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, matchPath, useLocation, useNavigate, useNavigationType, Location } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'motion/react';
import BottomNav from './components/BottomNav';
import Navbar from './components/Navbar';
import { OverlayContext } from './components/OverlayContext';
import TitleModal from './components/detail/TitleModal';
import Footer from './components/Footer';
import LoadingScreen from './components/LoadingScreen';
import ErrorBoundary from './components/ErrorBoundary';
import ScrollManager from './components/ScrollManager';
import Toaster from './components/Toaster';

const Home = lazy(() => import('./pages/Home'));
const Movies = lazy(() => import('./pages/Movies'));
const TVShows = lazy(() => import('./pages/TVShows'));
const Anime = lazy(() => import('./pages/Anime'));
const Service = lazy(() => import('./pages/Service'));
const Person = lazy(() => import('./pages/Person'));
const Detail = lazy(() => import('./pages/Detail'));
const Watch = lazy(() => import('./pages/Watch'));
const Search = lazy(() => import('./pages/Search'));
const MyList = lazy(() => import('./pages/MyList'));
const Donate = lazy(() => import('./pages/Donate'));
const Apps = lazy(() => import('./pages/Apps'));
const Ads = lazy(() => import('./pages/Ads'));
const Docs = lazy(() => import('./pages/Docs'));
const Privacy = lazy(() => import('./pages/Privacy'));
const License = lazy(() => import('./pages/License'));

/** The title an address points to. Those open on top of a page instead of replacing it. */
function getOpenTitle(pathname: string) {
  const match = matchPath('/:type/:id', pathname);
  const { type, id } = match?.params ?? {};
  return id && (type === 'movie' || type === 'tv') ? { type, id } as const : null;
}

const HOME: Location = { pathname: '/', search: '', hash: '', state: null, key: 'home' };
/** React Router numbers history entries, which tells how far back the page under a title is. */
const historyIndex = (): number => window.history.state?.idx ?? 0;

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const isWatching = location.pathname.startsWith('/watch');
  const openTitle = getOpenTitle(location.pathname);

  // The page a title was opened from stays on screen behind it: the nearest ordinary page further
  // back in the history. A title opened directly gets the home page.
  const pages = useRef(new Map<number, Location>());
  const findPageUnder = () => {
    const index = Math.max(-1, ...[...pages.current.keys()].filter((key) => key < historyIndex()));
    return { index, location: pages.current.get(index) ?? HOME };
  };
  useEffect(() => {
    const index = historyIndex();
    if (navigationType === 'PUSH') {
      // Opening something new throws away whatever Forward led to.
      for (const key of pages.current.keys()) if (key >= index) pages.current.delete(key);
    }
    if (!openTitle && !isWatching) pages.current.set(index, location);
  }, [location, navigationType, openTitle, isWatching]);
  const page = openTitle ? findPageUnder().location : location;

  const closeTitle = () => {
    const { index } = findPageUnder();
    // Going back, rather than forward to the same page, keeps the Back button useful.
    if (index >= 0) navigate(index - historyIndex());
    else navigate(HOME, { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#141414] text-white">
      <ScrollManager location={page} />
      <OverlayContext.Provider value={!!openTitle}>
        <div className="flex flex-1 flex-col" inert={!!openTitle}>
          {!isWatching && (
            <a href="#main" className="sr-only z-[300] rounded bg-white px-4 py-2 font-bold text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
              Skip to content
            </a>
          )}
          {!isWatching && <Navbar pathname={page.pathname} />}
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {/* Keyed so moving to another page recovers from an error */}
            <ErrorBoundary key={isWatching ? 'watch' : page.pathname}>
              <Suspense fallback={<LoadingScreen />}>
                <Routes location={page}>
                  <Route path="/" element={<Home />} />
                  <Route path="/movies" element={<Movies />} />
                  <Route path="/tv" element={<TVShows />} />
                  <Route path="/anime" element={<Anime />} />
                  <Route path="/service/:slug" element={<Service />} />
                  <Route path="/person/:id" element={<Person />} />
                  <Route path="/my-list" element={<MyList />} />
                  <Route path="/donate" element={<Donate />} />
                  <Route path="/apps" element={<Apps />} />
                  <Route path="/ads" element={<Ads />} />
                  <Route path="/docs" element={<Docs />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/license" element={<License />} />
                  <Route path="/watch/movie/:id" element={<Watch type="movie" />} />
                  <Route path="/watch/tv/:id/:season/:episode" element={<Watch type="tv" />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </main>
          {!isWatching && <Footer />}
          {!isWatching && <BottomNav pathname={page.pathname} />}
        </div>
      </OverlayContext.Provider>

      <AnimatePresence>
        {openTitle && (
          <TitleModal key="title" titleKey={location.pathname} onClose={closeTitle}>
            <ErrorBoundary key={location.pathname}>
              <Suspense fallback={<div className="aspect-video animate-pulse bg-[#232323]" />}>
                <Detail {...openTitle} />
              </Suspense>
            </ErrorBoundary>
          </TitleModal>
        )}
      </AnimatePresence>
      <Toaster />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </MotionConfig>
  );
}
