import { Link } from 'react-router-dom';
import { Bookmark, Clapperboard, House, Search, Sparkles, Tv } from 'lucide-react';
import { cn } from '../lib/utils';

const LINKS = [
  { name: 'Home', path: '/', icon: House },
  { name: 'Shows', path: '/tv', icon: Tv },
  { name: 'Movies', path: '/movies', icon: Clapperboard },
  { name: 'Anime', path: '/anime', icon: Sparkles },
  { name: 'My List', path: '/my-list', icon: Bookmark },
  { name: 'Search', path: '/search', icon: Search },
];

/** Phone navigation, within reach of a thumb. Wider screens have the links at the top. */
export default function BottomNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-6 border-t border-white/10 bg-[#121212]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      {LINKS.map(({ name, path, icon: Icon }) => (
        <Link
          key={path}
          to={path}
          aria-current={path === pathname ? 'page' : undefined}
          className={cn('flex h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium', path === pathname ? 'text-white' : 'text-white/55')}
        >
          <Icon size={21} strokeWidth={path === pathname ? 2.6 : 2} aria-hidden />
          {name}
        </Link>
      ))}
    </nav>
  );
}
