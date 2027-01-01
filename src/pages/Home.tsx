import { useLayoutEffect } from 'react';
import HeroSection from '../components/HeroSection';
import MediaRow from '../components/MediaRow';
import ServicesRow from '../components/ServicesRow';
import TopTenRow from '../components/TopTenRow';
import * as tmdb from '../lib/tmdb';
import { moviesToRetire, recentTitles, watchAgain, withoutWatched } from '../lib/personal';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useNewEpisodes } from '../hooks/useNewEpisodes';
import { useUserLists } from '../hooks/useUserLists';
import { progressKey, useProgressStore } from '../store/useProgressStore';
import { MediaBase } from '../types/tmdb';

interface SectionConfig {
  title: string;
  fetchFn: () => Promise<MediaBase[]>;
  type: 'movie' | 'tv';
  href?: string;
}

const genreSection = (title: string, type: 'movie' | 'tv', genreId: number): SectionConfig => ({
  title,
  type,
  fetchFn: () => tmdb.getByGenre(type, genreId),
  href: `/${type === 'tv' ? 'tv' : 'movies'}?genre=${genreId}`,
});

const fetchFeatured = () => tmdb.getTrending('all', 'week');
const fetchToday = () => tmdb.getTrending('all', 'day');

const SECTIONS: SectionConfig[] = [
  { title: 'Trending Now', fetchFn: () => tmdb.getTrending('movie'), type: 'movie' },
  { title: 'Popular TV Shows', fetchFn: () => tmdb.getPopular('tv'), type: 'tv' },
  { title: 'Top Rated Movies', fetchFn: () => tmdb.getTopRated('movie'), type: 'movie' },
  genreSection('Action & Adventure', 'movie', 28),
  genreSection('Comedies', 'movie', 35),
  genreSection('Thrillers', 'movie', 53),
  genreSection('Sci-Fi', 'movie', 878),
  genreSection('Horror', 'movie', 27),
  genreSection('Animated Series', 'tv', 16),
  genreSection('Documentaries', 'movie', 99),
  { title: 'Binge-Worthy Series', fetchFn: () => tmdb.getTopRated('tv'), type: 'tv' },
];

export default function Home() {
  const { continueWatching, watched, finished, removeFromContinueWatching, finishTitle, removeFromFinished } = useUserLists();
  const newEpisodes = useNewEpisodes();
  useDocumentTitle();

  // Before the first paint, so nobody sees a card disappear.
  useLayoutEffect(() => {
    const { progress, clear } = useProgressStore.getState();
    for (const { tmdbId, lastWatched } of moviesToRetire(continueWatching, progress)) {
      finishTitle(tmdbId, 'movie', lastWatched);
      clear(progressKey('movie', tmdbId));
    }
  }, [continueWatching, finishTitle]);

  const recommendations: SectionConfig[] = recentTitles(watched, 2).map(({ type, tmdbId, title }) => ({
    title: `Because you watched ${title}`,
    type,
    fetchFn: async () => withoutWatched(await tmdb.getRecommendations(type, tmdbId), watched, type),
  }));
  const finishedTitles = watchAgain(finished, continueWatching, 20);

  return (
    <div className="pb-20">
      <HeroSection fetchFn={fetchFeatured} reportErrors />

      <div className="rows">
        {continueWatching.length > 0 && (
          <MediaRow
            title="Continue Watching"
            items={continueWatching}
            type="all"
            listType="continue_watching"
            onRemove={removeFromContinueWatching}
          />
        )}
        {newEpisodes.length > 0 && <MediaRow title="New Episodes" items={newEpisodes} type="tv" badge="New Episode" />}
        {finishedTitles.length > 0 && (
          <MediaRow title="Watch Again" items={finishedTitles} type="all" onRemove={removeFromFinished} />
        )}
        <TopTenRow title="Top 10 Today" fetchFn={fetchToday} />
        {recommendations.map((section) => <MediaRow key={section.title} {...section} />)}
        <ServicesRow />
        {SECTIONS.map((section) => <MediaRow key={section.title} {...section} />)}
      </div>
    </div>
  );
}
