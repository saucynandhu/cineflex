# Cineflex — Change Log

## [2027-01-01] — Mac and Android apps (3.1.0)
### Changes Made:
- Cineflex for Mac and for Android: the site in its own window, with the players' ad servers blocked and every pop-up refused. All three players work.
- Both apps update themselves. The Mac app installs an update on restart or when you quit; the Android app when you leave it, never while you watch.
- The list of blocked ad servers lives on the site (`public/app/rules.json`), so it can grow without a new app.
- New Get the app page, with downloads and install steps. It replaces "Install app" in the menu.
- Ads page: recommends Brave and uBlock Origin Lite (the old uBlock Origin no longer runs in Chrome) and lists the current players.
- Support page links to Ko-fi.

### Known Issues / Left To Do:
- The Mac app isn't notarized by Apple, so the first launch needs Open Anyway in System Settings.
- Ads that are part of the video itself can't be blocked.
- Each app starts with its own empty list; move yours with a backup file.

### Branch:
- feat/apps

## [2027-01-01] — Netflix-style redesign and discovery (3.0.0)
### Changes Made:
- New look: full-width banner with trailer, cards with the title on the artwork, cards that tilt and shine on hover with the name, actions and a trailer on the picture, and titles that open on top of the page.
- Top 10 Today row, and a page for each streaming service (US catalogue).
- Shows, Movies, Anime and service pages filter by genre, year, service and country, and sort by rating or date.
- New Anime page with shows and movies.
- Title pages show age rating, when a movie would end, trailers and clips, and a cast that links to each person's other titles.
- Phones: bottom navigation bar and poster cards.
- Installable as an app. Bell for new episodes. Surprise Me, Donate and history moved to the menu at the top right.

### Known Issues / Left To Do:
- An installed app on iPhone or Mac keeps its own list and history; move them with a backup file.
- Title artwork comes from TMDB volunteers, so a few cards show a tagline instead of the title.

### Branch:
- feat/discovery

## [2027-01-01] — Mark as Watched (2.7.1)
### Changes Made:
- Continue Watching cards and title pages have a "Mark as watched" button, with undo. It covers VidSrc.me and SuperEmbed, which report no position.

### Branch:
- feat/mark-watched

## [2027-01-01] — Watch Again (2.7.0)
### Changes Made:
- Finished movies, and series with no next episode, move from Continue Watching to a new Watch Again row, latest first.
- A movie counts as finished in its last 8%, at most 10 minutes. Episodes keep their last 5%.
- The place in a movie's last scenes is kept for a day, in case you stop before the real ending.
- Movies at least 75% watched and untouched for 30 days also move to Watch Again.
- New Episodes also covers shows you've caught up on.
- Clearing history clears Watch Again. Backups include it.

### Known Issues / Left To Do:
- VidSrc.me and SuperEmbed report no position, so titles played there aren't marked finished automatically.

### Branch:
- feat/watch-again

## [2026-12-31] — Follow the player's episode (2.6.1)
### Changes Made:
- Using VidFast's own Next button now updates the page, Continue Watching, history and saved position.
- The page also follows VidSrc.me when it reports a different episode. SuperEmbed reports nothing.

### Branch:
- fix/follow-player-episode

## [2026-12-30] — Resume, Recommendations and Backup (2.6.0)
### Changes Made:
- VidFast is now the default source. Removed VidKing (domain gone), VidSrc.cc (offline) and 2Embed (refuses embeds).
- VidFast resumes at the minute you stopped, with progress bars on cards and episodes.
- Each season and movie remembers the video source last used for it.
- Finishing an episode moves Continue Watching to the next one; finishing a movie removes it.
- Home shows "Because you watched" and "New Episodes" rows.
- My List can be backed up to a file and restored. The 100-title limit is now 1,000.
- Shared links show the title's own artwork in chat apps.
- Fullscreen works when a source redirects to another domain.

### Known Issues / Left To Do:
- VidSrc.me and SuperEmbed don't report progress, so they resume at the episode only.

### Branch:
- feat/resume-and-recommendations

## [2026-12-30] — Experience Polish (2.5.0)
### Changes Made:
- Removed downloads: the download service is offline and the RapidAPI key no longer works.
- Cards always show title, year and rating. Rows no longer trap page scrolling and offer a retry if they fail.
- Movies and TV pages load row by row, keep the chosen genre in the URL, and keep loading genre results.
- Search finds titles by actor or director, and shows trending titles before you type.
- Detail page: new layout, working retry, trailer sound button, "Resume" label, cast and facts in one tab.
- Player: starts immediately, unclipped controls, episode picker, remembered source, and Back leaves the player.
- My List has a Watch history tab; removals can be undone.
- New pages open at the top, and Back returns to where you were.
- Keyboard focus rings, reduced-motion support, and page titles.
- Corrected two inaccurate privacy statements (IP masking on the Ads page, proxying in Docs).

### Known Issues / Left To Do:
- Third-party embed availability can still change outside of Cineflex control.

### Branch:
- feat/ux-polish

## [2026-08-07] — Source Provider Cleanup
### Changes Made:
- Set VidSrc.me as the default watch-page video source.
- Added VidKing as the second video source option.
- Themed VidKing embeds with the Cineflex red player color.
- Removed broken providers from the source switcher: VidLink, AutoEmbed, AutoEmbed.co, VidSrc.icu, VidSrc.vip, Rivestream, and Pstream.
- Removed the Cineflex watch-page title from the top bar to avoid duplicating titles shown inside embedded players.
- Updated source tests to match the current provider list.
- Updated README provider documentation and the Donate page version badge.

### Files Modified:
- README.md — Documented the current supported video providers.
- src/lib/sources.ts — Removed broken source IDs, dropdown entries, and embed URL patterns.
- src/pages/Watch.tsx — Changed the default player source to VidSrc.me and removed the redundant top-bar media title.
- src/lib/sources.test.ts — Updated source tests for the current provider behavior.
- src/pages/Donate.tsx — Bumped the displayed stable version.

### Known Issues / Left To Do:
- Third-party embed availability can still change outside of Cineflex control.

### Branch:
- main

## [2026-05-20] — Session Summary
### Changes Made:
- Created `DESIGN_SYSTEM.md` in the project root, providing full documentation of the Cineflex visual identity, color palette, typography, components, and layout rules.
- Added global adult content filtering to all TMDB API calls by setting `include_adult: false` in the axios interceptor.
- Added a "Surprise Me" feature to the Navbar (desktop and mobile) that picks a random trending item.
- Removed progress bars from "Continue Watching" cards and detail pages.
- Redesigned the Watch page with external controls (top and bottom bars) and removed the global Navbar/Footer from it.
- Added a movie franchise/collection section to the movie detail page.
- Removed language and region restrictions from TMDB API calls to allow global content while keeping metadata in English.

### Files Modified:
- DESIGN_SYSTEM.md — New file documenting the design system.
- src/components/Navbar.tsx — Added "Surprise Me" button and random trending fetch logic.
- src/lib/tmdb.ts — Added adult content filtering, movie collections fetch, and removed language/era filters.
- src/pages/Watch.tsx — Complete redesign to flex column with persistent external controls.
- src/App.tsx — Implemented conditional rendering to hide global UI on Watch page.
- src/pages/Detail.tsx — Added movie collections section and removed progress bar.
- src/components/MediaCard.tsx — Removed progress bar JSX.
- CHANGES.md — Updated with session summary.

### Known Issues / Left To Do:
- None

### Branch:
- main
