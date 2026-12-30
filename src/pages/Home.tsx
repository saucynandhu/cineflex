import { useState, useEffect } from 'react';
import HeroSection from '../components/HeroSection';
import MediaRow from '../components/MediaRow';
import * as tmdb from '../lib/tmdb';
import { recentTitles, withoutWatched } from '../lib/personal';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useNewEpisodes } from '../hooks/useNewEpisodes';
import { useUserLists } from '../hooks/useUserLists';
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
  const [genreMap, setGenreMap] = useState<Record<number, string>>({});
  const { continueWatching, watched, removeFromContinueWatching } = useUserLists();
  const newEpisodes = useNewEpisodes();
  useDocumentTitle();

  useEffect(() => {
    let active = true;
    // Only labels the hero, so the page never waits for it.
    Promise.all([tmdb.getGenres('movie'), tmdb.getGenres('tv')])
      .then((lists) => {
        if (active) setGenreMap(Object.fromEntries(lists.flat().map((genre) => [genre.id, genre.name])));
      })
      .catch(console.error);
    return () => { active = false; };
  }, []);

  const recommendations: SectionConfig[] = recentTitles(watched, 2).map(({ type, tmdbId, title }) => ({
    title: `Because you watched ${title}`,
    type,
    fetchFn: async () => withoutWatched(await tmdb.getRecommendations(type, tmdbId), watched, type),
  }));
  const [trending, ...otherSections] = SECTIONS;

  return (
    <div className="pb-20">
      <HeroSection genreMap={genreMap} />

      <div className="relative z-10 space-y-10 pt-4 md:space-y-12">
        {continueWatching.length > 0 && (
          <MediaRow
            title="Continue Watching"
            items={continueWatching}
            type="all"
            listType="continue_watching"
            onRemove={removeFromContinueWatching}
          />
        )}
        {newEpisodes.length > 0 && <MediaRow title="New Episodes" items={newEpisodes} type="tv" />}
        {[trending, ...recommendations, ...otherSections].map((section) => <MediaRow key={section.title} {...section} />)}
      </div>
    </div>
  );
}
