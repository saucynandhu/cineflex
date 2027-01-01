import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link } from 'react-router-dom';
import App from './App';

// Only moving between pages is tested here, so the pages themselves are stand-ins.
vi.mock('./components/Navbar', () => ({ default: () => null }));
vi.mock('./components/Footer', () => ({ default: () => null }));
vi.mock('./components/BottomNav', () => ({ default: () => null }));
vi.mock('./components/LoadingScreen', () => ({ default: () => null }));
vi.mock('./pages/Home', () => ({ default: () => <p>Home page</p> }));
vi.mock('./pages/Movies', () => ({ default: () => <><p>Movies page</p><Link to="/movie/1">Open one</Link></> }));
vi.mock('./pages/Person', () => ({ default: () => <p>Person page</p> }));
vi.mock('./pages/Detail', () => ({
  default: ({ id }: { id: string }) => <><p>Title {id}</p><Link to="/movie/2">Similar</Link><Link to="/person/5">Actor</Link></>,
}));
// The test browser rejects cancelled animations.
vi.mock('motion/react', async () => {
  const { createElement, forwardRef } = await import('react');
  const div = forwardRef(({ initial: _i, animate: _a, exit: _e, transition: _t, ...props }: Record<string, unknown>, ref) => createElement('div', { ...props, ref }));
  const Pass = ({ children }: { children?: unknown }) => children;
  return { motion: { div }, AnimatePresence: Pass, MotionConfig: Pass };
});

/** The test browser doesn't go back in its history, so this keeps one. */
function openAt(path: string) {
  let entries: { state: unknown; url: string }[] = [{ state: null, url: path }];
  let index = 0;
  const show = (state: unknown, url?: string | URL | null) => {
    window.happyDOM.setURL(new URL(String(url ?? window.location.href), 'http://localhost/').href);
    vi.spyOn(window.history, 'state', 'get').mockReturnValue(state);
  };
  vi.spyOn(window.history, 'pushState').mockImplementation((state, _, url) => {
    entries = [...entries.slice(0, ++index), { state, url: String(url) }];
    show(state, url);
  });
  vi.spyOn(window.history, 'replaceState').mockImplementation((state, _, url) => {
    entries[index] = { state, url: String(url ?? entries[index].url) };
    show(state, entries[index].url);
  });
  vi.spyOn(window.history, 'go').mockImplementation((delta = 0) => {
    index += delta;
    show(entries[index].state, entries[index].url);
    window.dispatchEvent(new PopStateEvent('popstate', { state: entries[index].state }));
  });
  show(null, path);
  render(<App />);
}

declare global { interface Window { happyDOM: { setURL(url: string): void } } }

const path = () => window.location.pathname + window.location.search;
const click = async (name: string) => userEvent.click(await screen.findByText(name));
const close = () => userEvent.click(screen.getByRole('button', { name: 'Close' }));

beforeEach(() => vi.restoreAllMocks());

describe('opening titles', () => {
  it('opens over the page it came from and closes back to it', async () => {
    openAt('/movies?sort=rating');
    await click('Open one');
    expect(await screen.findByText('Title 1')).toBeInTheDocument();
    expect(screen.getByText('Movies page')).toBeInTheDocument();
    await close();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(path()).toBe('/movies?sort=rating');
  });

  it('closes straight to the page after moving from title to title', async () => {
    openAt('/movies');
    await click('Open one');
    await click('Similar');
    expect(await screen.findByText('Title 2')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(path()).toBe('/movies'));
  });

  it('shows the original page again after going to a person and back', async () => {
    openAt('/movies');
    await click('Open one');
    await click('Actor');
    expect(await screen.findByText('Person page')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    window.history.go(-1);
    expect(await screen.findByText('Title 1')).toBeInTheDocument();
    expect(screen.getByText('Movies page')).toBeInTheDocument();
    await close();
    await waitFor(() => expect(path()).toBe('/movies'));
  });

  it('puts the home page under a title opened from a link', async () => {
    openAt('/tv/9');
    expect(await screen.findByText('Title 9')).toBeInTheDocument();
    expect(await screen.findByText('Home page')).toBeInTheDocument();
    await close();
    await waitFor(() => expect(path()).toBe('/'));
  });
});
