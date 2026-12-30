import { useEffect } from 'react';

/** Sets the browser tab title, e.g. "Inception · Cineflex". */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · Cineflex` : 'Cineflex';
  }, [title]);
}
