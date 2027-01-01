import BrowsePage, { BrowseSection } from '../components/BrowsePage';
import * as tmdb from '../lib/tmdb';

const SECTIONS: BrowseSection[] = [
  { title: 'Trending Movies', fetchFn: () => tmdb.getTrending('movie') },
  { title: 'Top Rated', fetchFn: () => tmdb.getTopRated('movie') },
  { title: 'Action', genreId: 28 },
  { title: 'Comedy', genreId: 35 },
  { title: 'Horror', genreId: 27 },
  { title: 'Thriller', genreId: 53 },
  { title: 'Romance', genreId: 10749 },
  { title: 'Sci-Fi', genreId: 878 },
];
const sections = () => SECTIONS;

export default function Movies() {
  return <BrowsePage type="movie" title="Movies" sections={sections} />;
}
