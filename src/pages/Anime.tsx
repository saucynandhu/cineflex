import BrowsePage, { BrowseSection } from '../components/BrowsePage';
import { ANIMATION_GENRE, ANIME_PARAMS, DiscoverParams } from '../lib/discover';
import { MediaType } from '../lib/media';
import { discover } from '../lib/tmdb';

/** Leaves out the very old and obscure titles that TMDB ranks high for a day. */
const KNOWN: DiscoverParams = { 'vote_count.gte': 200 };

const list = (type: MediaType, params: DiscoverParams) => async () => (await discover(type, { ...ANIME_PARAMS, ...params })).results;

const yearAgo = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 1);
  return date.toLocaleDateString('en-CA');
};

const SECTIONS: Record<MediaType, BrowseSection[]> = {
  tv: [
    { title: 'Popular Anime', fetchFn: list('tv', KNOWN) },
    { title: 'New This Year', fetchFn: () => list('tv', { 'first_air_date.gte': yearAgo(), 'vote_count.gte': 5 })() },
    { title: 'Top Rated Anime', fetchFn: list('tv', { sort_by: 'vote_average.desc', 'vote_count.gte': 500 }) },
    { title: 'Action & Adventure', genreId: 10759 },
    { title: 'Sci-Fi & Fantasy', genreId: 10765 },
    { title: 'Comedy', genreId: 35 },
    { title: 'Mystery', genreId: 9648 },
  ],
  movie: [
    { title: 'Popular Anime Movies', fetchFn: list('movie', KNOWN) },
    { title: 'Top Rated Anime Movies', fetchFn: list('movie', { sort_by: 'vote_average.desc', 'vote_count.gte': 500 }) },
    { title: 'Action', genreId: 28 },
    { title: 'Fantasy', genreId: 14 },
    { title: 'Romance', genreId: 10749 },
    { title: 'Family', genreId: 10751 },
  ],
};
const sections = (type: MediaType) => SECTIONS[type];

export default function Anime() {
  return (
    <BrowsePage
      type="tv"
      switchable
      title="Anime"
      base={ANIME_PARAMS}
      sections={sections}
      hideFilters={['country']}
      hiddenGenre={ANIMATION_GENRE}
    />
  );
}
