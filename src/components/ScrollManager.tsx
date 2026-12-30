import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const RESTORE_TIMEOUT_MS = 1500;

/** Starts new pages at the top and puts Back/Forward where the user left off. */
export default function ScrollManager() {
  const { key, pathname } = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const previousPath = useRef(pathname);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
  }, []);

  useLayoutEffect(() => {
    const samePage = previousPath.current === pathname;
    previousPath.current = pathname;
    let frame = 0;

    if (navigationType === 'POP') {
      const target = positions.current.get(key) ?? 0;
      const deadline = performance.now() + RESTORE_TIMEOUT_MS;
      // The page may still be loading, so wait until it is tall enough.
      const restore = () => {
        window.scrollTo({ top: target, behavior: 'instant' });
        if (Math.abs(window.scrollY - target) > 2 && performance.now() < deadline) {
          frame = requestAnimationFrame(restore);
        }
      };
      restore();
    } else if (navigationType === 'PUSH' || !samePage) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    const cancelRestore = () => cancelAnimationFrame(frame);
    const save = () => positions.current.set(key, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    window.addEventListener('wheel', cancelRestore, { passive: true });
    window.addEventListener('touchstart', cancelRestore, { passive: true });
    return () => {
      cancelRestore();
      window.removeEventListener('scroll', save);
      window.removeEventListener('wheel', cancelRestore);
      window.removeEventListener('touchstart', cancelRestore);
    };
  }, [key, pathname, navigationType]);

  return null;
}
