# CineFlex — Netflix-Style Streaming Frontend

![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-blue?style=for-the-badge&logo=tailwind-css)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite)

A personal Netflix-style streaming frontend built with React 19, Vite, and TMDB. This project provides a sleek, responsive UI for browsing and watching movies and TV shows using third-party embedding services.

## Features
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

## Project Structure
```
cineflex/
├── public/             # Static assets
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
- `/search?q=` — Search results page
- `/my-list` — Personal watch later list

## Legal Disclaimer
This project is for educational and personal use only. It does not host, store, or distribute any media content. All video content is sourced directly from third-party embedding services. The developers are not responsible for the content provided by these external sources.

## License
Distributed under the MIT License. See `LICENSE` for more information.
 
