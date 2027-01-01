import { Link } from 'react-router-dom';

const LINKS = [
  { to: '/donate', label: 'Support Cineflex' },
  { to: '/apps', label: 'Get the app' },
  { to: '/ads', label: 'About ads' },
  { to: '/docs', label: 'Help & docs' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/license', label: 'License' },
];

export default function Footer() {
  return (
    <footer className="mx-auto w-full max-w-[980px] px-4 pb-28 pt-10 text-[13px] text-[#808080] md:px-12 md:pb-12">
      <nav aria-label="Footer" className="grid grid-cols-2 gap-y-4 sm:grid-cols-3 md:grid-cols-6">
        {LINKS.map((link) => (
          <Link key={link.to} to={link.to} className="hover:underline">{link.label}</Link>
        ))}
      </nav>
      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
        <img
          src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg"
          alt="TMDB"
          className="h-2.5 w-auto"
          loading="lazy"
        />
        <p>This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability by JustWatch.</p>
      </div>
    </footer>
  );
}
