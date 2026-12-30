import BrowsePage, { BrowseSection } from '../components/BrowsePage';
import * as tmdb from '../lib/tmdb';

const SECTIONS: BrowseSection[] = [
  { title: 'Trending Series', fetchFn: () => tmdb.getTrending('tv') },
  { title: 'Top Rated', fetchFn: () => tmdb.getTopRated('tv') },
  { title: 'Animation', genreId: 16 },
  { title: 'Drama', genreId: 18 },
  { title: 'Sci-Fi & Fantasy', genreId: 10765 },
  { title: 'Mystery', genreId: 9648 },
];

export default function TVShows() {
  return <BrowsePage type="tv" title="TV Shows" sections={SECTIONS} />;
}
