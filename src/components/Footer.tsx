import { Link } from 'react-router-dom';

const LINKS = [
  { to: '/donate', label: 'Support Cineflex' },
  { to: '/ads', label: 'About ads' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/license', label: 'License' },
  { to: '/docs', label: 'Docs' },
];

export default function Footer() {
  return (
    <footer className="border-t border-white/10 px-4 py-10 md:px-12">
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/60">
        {LINKS.map((link) => (
          <Link key={link.to} to={link.to} className="transition-colors hover:text-white">{link.label}</Link>
        ))}
      </nav>
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <img
          src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg"
          alt="TMDB"
          className="h-3 w-auto"
          loading="lazy"
        />
        <p className="text-xs text-white/50">
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </div>
    </footer>
  );
}
