import { useEffect } from 'react';

const titles: { page?: string; overlay?: string } = {};

/**
 * Sets the browser tab title, e.g. "Inception · Cineflex". A title opened on top
 * of a page (`overlay`) wins while it is open, and the page's own comes back after.
 */
export function useDocumentTitle(title?: string, overlay = false) {
  useEffect(() => {
    const slot = overlay ? 'overlay' : 'page';
    const apply = () => {
      const shown = titles.overlay || titles.page;
      document.title = shown ? `${shown} · Cineflex` : 'Cineflex';
    };
    titles[slot] = title;
    apply();
    if (!overlay) return;
    return () => {
      titles.overlay = undefined;
      apply();
    };
  }, [title, overlay]);
}
