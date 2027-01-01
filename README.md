# CineFlex — Netflix-Style Streaming Frontend

![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-blue?style=for-the-badge&logo=tailwind-css)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite)

A personal Netflix-style streaming frontend built with React 19, Vite, and TMDB. This project provides a sleek, responsive UI for browsing and watching movies and TV shows using third-party embedding services.

**Live site:** [netflixdupe.vercel.app](https://netflixdupe.vercel.app) · **Apps for Mac and Android:** [netflixdupe.vercel.app/apps](https://netflixdupe.vercel.app/apps) · **Support:** [ko-fi.com/nandhu_sauce](https://ko-fi.com/nandhu_sauce)

## What's New
The full history is in [CHANGES.md](CHANGES.md).

**3.1 — Apps**
- Mac and Android apps that block the players' ads and pop-ups, and update themselves.
- Get the app page, a refreshed ads page, and a Ko-fi link.

**3.0 — New look and discovery**
- Netflix-style redesign: full-width trailer banner, titles that open on top of the page, cards that tilt, shine and play the trailer on hover.
- Top 10 Today, pages for each streaming service, an Anime page, and filters by genre, year, service and country.
- Age ratings, end times, trailers and clips, and a cast that links to each person's other titles.
- Phone navigation bar, installable web app, and a bell for new episodes.

**2.7 — Watch Again**
- Finished titles move from Continue Watching to a Watch Again row, and anything can be marked as watched by hand.

**2.6 — Resume and recommendations**
- VidFast resumes at the minute you stopped, with progress bars on cards and episodes.
- "Because you watched" and "New Episodes" rows, and the page follows the player to the next episode.
- The source is remembered for each season and movie. Backup and restore, link previews, and working fullscreen.
- Dead sources removed: VidKing, VidSrc.cc and 2Embed.

**2.5 — Polish**
- Search by actor or director, endless genre results, an episode picker, undo, retries when something fails, and keyboard and reduced-motion support.
- Removed downloads, whose service had shut down.

## Features
- **Mac & Android Apps**: Ads and pop-ups blocked, with automatic updates.
- **Browse Trending & Top Rated**: Explore the latest and greatest in movies and TV shows.
- **Streaming Services & Filters**: Browse by service, genre, year and country, sorted how you like.
- **Top 10 Today & Anime**: A daily ranking, and a page just for anime.
- **Trailers & Cast**: Watch clips on every title, and see what else each person is in.
- **Installable**: Add it to a phone or computer like an app.
- **Search**: Find titles, actors or directors, filter by type, and keep scrolling for more.
- **Intelligent Lazy Loading**: Optimized performance with rows that only fetch data when visible.
- **Watch Again**: Finished titles leave Continue Watching for their own row, latest first.
- **My List & Watch History**: Saved in your browser, with undo when you remove something.
- **Source Switcher**: Switch between video providers; your choice is remembered for each season and movie.
- **Episode Picker**: Jump to any episode or season from inside the player.
- **Detailed Metadata**: Full detail pages with cast, ratings, release years, and descriptions.
- **Embedded Video Player**: Integrated player with multiple source options for reliable streaming.
- **Responsive Dark UI**: A fully responsive, Netflix-inspired dark theme optimized for all devices.
- **Smooth Animations**: High-quality hover effects and transitions using Framer Motion.

## Tech Stack
- **Framework**: React 19 (Vite)
- **State Management**: Zustand (with Persistence)
- **Performance**: Intersection Observer API (Lazy Loading)
- **Routing**: React Router 7
- **Styling**: Tailwind CSS 4
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **API**: The Movie Database (TMDB)
- **Video Sources**: Third-party provider list, with VidFast as the default player.
- **Resume**: VidFast picks up at the minute you stopped. Other sources resume at the episode.
- **Personal rows**: "Because you watched" and "New Episodes", worked out in the browser.
- **Backup & Restore**: Save your list and history to a file from My List.
- **Link previews**: Shared titles show their own artwork (`api/preview.ts`, crawlers only).

## Getting Started

### Prerequisites
- Node.js 18 or higher
- A TMDB API Key

### Installation
1. **Clone the repo**:
   ```bash
   git clone https://github.com/saucynandhu/cineflex.git
   cd cineflex
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory and add your TMDB API key:
   ```env
   VITE_TMDB_API_KEY=your_tmdb_api_key
   ```
   *Note: You can get a free API key by signing up at [TheMovieDB.org](https://www.themoviedb.org/settings/api).*

4. **Run the development server**:
   ```bash
   npm run dev
   ```

5. **Open the app**:
   Navigate to [http://localhost:5173](http://localhost:5173) in your browser.

## Environment Variables
| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_TMDB_API_KEY` | Your TMDB API Key for fetching metadata. | Yes |

## Video Providers
The watch page defaults to VidFast and keeps only providers that are currently supported in the source switcher:

- VidFast
- VidSrc.me
- SuperEmbed

The player starts with the source last used for that season or movie, or your latest pick for a new title.

The watch-page top bar intentionally omits the media title because several embedded players show their own title inside the iframe.

## Mac and Android Apps
Both are small native shells around the live site, so changes to the site reach them right away. They block the servers listed in `public/app/rules.json`, which they fetch from the site at each start, and never open a pop-up.

They check `latest.json` in the newest GitHub release when they start and every few hours. The Mac app only accepts an update signed with our key. Android only accepts one signed with the same key as the installed app.

To release a new version, raise the number in `apps/version.txt` and run:
```bash
apps/release.sh publish
```
It needs a Mac with the Xcode command line tools, a JDK, the Android SDK, and the signing keys in `~/.cineflex-signing`. **Back up that folder and never commit it:** without the keys, installed apps can no longer be updated. Without `publish`, the script only builds into `apps/build`.

## Project Structure
```
cineflex/
├── apps/               # Mac and Android apps, and their release script
├── public/             # Static assets, and the apps' block list
├── src/
│   ├── components/     # Reusable UI components (Navbar, MediaCard, etc.)
│   ├── hooks/          # Custom React hooks
│   ├── lib/            # Utility functions and API clients
│   ├── pages/          # Application pages (Home, Detail, Watch, etc.)
│   ├── types/          # TypeScript type definitions
│   └── main.tsx        # Application entry point
├── server.ts           # Optional Express proxy server
├── .env.example        # Example environment variables
├── package.json        # Project dependencies and scripts
└── tsconfig.json       # TypeScript configuration
```

## URL Structure
- `/` — Homepage (Trending & Popular)
- `/movies` — Browse all movies
- `/tv` — Browse all TV shows
- `/movie/[id]` — Movie detail page
- `/tv/[id]` — TV show detail page
- `/watch/movie/[id]` — Movie player
- `/watch/tv/[id]/[season]/[episode]` — TV player
- `/anime` — Anime shows and movies
- `/service/[slug]` — One streaming service
- `/person/[id]` — Everything a person is in
- `/apps` — Mac and Android downloads
- `/search?q=` — Search results page
- `/my-list` — Personal watch later list

## Legal Disclaimer
This project is for educational and personal use only. It does not host, store, or distribute any media content. All video content is sourced directly from third-party embedding services. The developers are not responsible for the content provided by these external sources.

## License
Distributed under the MIT License. See `LICENSE` for more information.
 
