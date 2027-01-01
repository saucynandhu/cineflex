import BrowsePage, { BrowseSection } from '../components/BrowsePage';
import * as tmdb from '../lib/tmdb';

const SECTIONS: BrowseSection[] = [
  { title: 'Trending Shows', fetchFn: () => tmdb.getTrending('tv') },
  { title: 'Top Rated', fetchFn: () => tmdb.getTopRated('tv') },
  { title: 'Drama', genreId: 18 },
  { title: 'Comedy', genreId: 35 },
  { title: 'Crime', genreId: 80 },
  { title: 'Sci-Fi & Fantasy', genreId: 10765 },
  { title: 'Mystery', genreId: 9648 },
  { title: 'Animation', genreId: 16 },
];
const sections = () => SECTIONS;

export default function TVShows() {
  return <BrowsePage type="tv" title="Shows" sections={sections} />;
}
