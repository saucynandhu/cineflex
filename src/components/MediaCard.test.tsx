import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MediaCard from './MediaCard';
import { useProgressStore } from '../store/useProgressStore';
import { useToastStore } from '../store/useToastStore';
import { useUserListsStore } from '../store/useUserListsStore';
import { MediaBase, MediaCardItem } from '../types/tmdb';

const getArtwork = vi.hoisted(() => vi.fn());
vi.mock('../lib/tmdb', async (original) => ({ ...await original<typeof import('../lib/tmdb')>(), getArtwork }));

const toggleWatchLater = vi.fn();
vi.mock('../hooks/useUserLists', () => ({
  useUserLists: () => ({
    toggleWatchLater: (item: unknown) => toggleWatchLater(item),
    isInWatchLater: vi.fn(() => false),
    removeFromContinueWatching: vi.fn(),
  }),
}));

function renderCard(item: MediaCardItem, props?: { type?: string; listType?: string; onRemove?: () => void }) {
  return render(
    <MemoryRouter>
      <MediaCard item={item} type={props?.type as any} listType={props?.listType as any} onRemove={props?.onRemove} />
    </MemoryRouter>
  );
}

const baseItem: MediaBase = {
  id: 123,
  title: 'Test Movie',
  overview: 'A great movie',
  poster_path: '/poster.jpg',
  backdrop_path: '/backdrop.jpg',
  vote_average: 8.5,
  vote_count: 1000,
  genre_ids: [28, 12],
  popularity: 100,
  media_type: 'movie',
  release_date: '2024-06-15',
};

// The test browser has no layout, so cards would never count as on screen.
vi.stubGlobal('IntersectionObserver', undefined);

beforeEach(() => {
  vi.clearAllMocks();
  getArtwork.mockResolvedValue({});
});

describe('MediaCard', () => {
  it('renders the item title', () => {
    renderCard(baseItem);
    expect(screen.getByRole('link', { name: 'Test Movie' })).toBeInTheDocument();
  });

  it('writes the title on a backdrop that does not show it', async () => {
    renderCard(baseItem);
    const img = await screen.findByRole('img', { name: 'Test Movie' });
    expect(img).toHaveAttribute('src', expect.stringContaining('/backdrop.jpg'));
    expect(screen.getByText('Test Movie', { selector: '.card__title-overlay *' })).toBeInTheDocument();
  });

  it('prefers artwork with the title on it', async () => {
    getArtwork.mockResolvedValue({ titled: '/titled.jpg', logo: '/logo.png' });
    renderCard(baseItem);
    const img = await screen.findByRole('img', { name: 'Test Movie' });
    expect(img).toHaveAttribute('src', expect.stringContaining('/titled.jpg'));
    expect(screen.queryByText('Test Movie', { selector: '.card__title-overlay *' })).not.toBeInTheDocument();
  });

  it('has the name, year and rating ready for hover', () => {
    renderCard(baseItem);
    expect(screen.getByText('Test Movie', { selector: '.card__name' })).toBeInTheDocument();
    expect(screen.getByText('2024')).toBeInTheDocument();
    expect(screen.getByText(baseItem.vote_average.toFixed(1))).toBeInTheDocument();
  });

  it('shows upcoming badge for future release dates', () => {
    const futureItem = {
      ...baseItem,
      release_date: '2099-01-01',
    };
    renderCard(futureItem);
    expect(screen.getByText('Upcoming', { selector: '.card__badge' })).toBeInTheDocument();
  });

  it('does not show upcoming badge for past dates', () => {
    renderCard(baseItem);
    expect(screen.queryByText('Upcoming')).not.toBeInTheDocument();
  });

  it('links to the details page', () => {
    renderCard(baseItem);
    expect(screen.getByRole('link', { name: 'Test Movie' })).toHaveAttribute('href', '/movie/123');
  });

  it('links the play button to the player', () => {
    renderCard(baseItem);
    expect(screen.getByRole('link', { name: 'Play Test Movie' })).toHaveAttribute('href', '/watch/movie/123');
  });

  it('has no play button for unreleased titles', () => {
    renderCard({ ...baseItem, release_date: '2099-01-01' });
    expect(screen.queryByRole('link', { name: 'Play Test Movie' })).not.toBeInTheDocument();
  });

  it('resumes the saved episode from Continue Watching', () => {
    renderCard({
      id: 7, tmdbId: 7, type: 'tv', title: 'Test Show', posterPath: '/p.jpg', year: '2020', addedAt: 1, season: 2, episode: 5,
    }, { type: 'all', listType: 'continue_watching' });
    expect(screen.getByRole('link', { name: 'Test Show' })).toHaveAttribute('href', '/watch/tv/7/2/5');
    expect(screen.getByText('S2 E5')).toBeInTheDocument();
  });

  it('saves the title to My List', async () => {
    renderCard(baseItem);
    await userEvent.click(screen.getByRole('button', { name: 'Add Test Movie to My List' }));
    expect(toggleWatchLater).toHaveBeenCalledWith(expect.objectContaining({ tmdbId: 123, type: 'movie', year: '2024' }));
  });

  it('shows the remove button only when removing is possible', async () => {
    const onRemove = vi.fn();
    const { unmount } = renderCard(baseItem);
    expect(screen.queryByRole('button', { name: /from this row/ })).not.toBeInTheDocument();
    unmount();
    renderCard(baseItem, { onRemove });
    await userEvent.click(screen.getByRole('button', { name: /from this row/ }));
    expect(onRemove).toHaveBeenCalledWith(123, 'movie');
  });

  it('shows the title when there is no artwork', async () => {
    renderCard({ ...baseItem, poster_path: '', backdrop_path: '' });
    await waitFor(() => expect(screen.getByText('Test Movie', { selector: '.card__fallback' })).toBeInTheDocument());
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('marks a title as watched from Continue Watching, with undo', async () => {
    const item = { id: 9, tmdbId: 9, type: 'movie' as const, title: 'Old Film', posterPath: '/p.jpg', year: '2001', addedAt: 1, watchedAt: 5 };
    const progress = { 'movie-9': { time: 100, duration: 1000, updatedAt: 5 } };
    useUserListsStore.setState({ continueWatching: [item], finished: [] });
    useProgressStore.setState({ progress });
    renderCard(item, { type: 'all', listType: 'continue_watching' });
    await userEvent.click(screen.getByRole('button', { name: 'Mark Old Film as watched' }));
    expect(useUserListsStore.getState().continueWatching).toEqual([]);
    expect(useUserListsStore.getState().finished[0].tmdbId).toBe(9);
    expect(useProgressStore.getState().progress).toEqual({});

    act(() => useToastStore.getState().onUndo?.());
    expect(useUserListsStore.getState().continueWatching).toEqual([item]);
    expect(useUserListsStore.getState().finished).toEqual([]);
    expect(useProgressStore.getState().progress).toEqual(progress);
  });

  it('offers marking as watched only in Continue Watching', () => {
    renderCard(baseItem);
    expect(screen.queryByRole('button', { name: /as watched/ })).not.toBeInTheDocument();
  });
});
