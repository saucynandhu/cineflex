import { RefObject, useEffect, useState } from 'react';
import { usePhoneLayout } from './useMediaQuery';
import { useSeen } from './useSeen';
import { Artwork, getArtwork, getImageUrl } from '../lib/tmdb';
import { MediaType, isStoredItem } from '../lib/media';
import { MediaCardItem } from '../types/tmdb';

export interface CardArt {
  /** Undefined while it is being looked up; empty when there is no picture. */
  src?: string;
  /** The title, when the picture doesn't already show it. */
  overlay?: 'text' | 'logo';
  logo?: string;
}

/**
 * Picks a card's picture. Posters already carry the title. Plain backdrops don't,
 * so wide cards look for a version that does, then for a logo, then use text.
 */
export function useCardArt(ref: RefObject<Element | null>, item: MediaCardItem, type: MediaType): CardArt {
  const phone = usePhoneLayout();
  const seen = useSeen(ref);
  const stored = isStoredItem(item);
  const id = Number(stored ? item.tmdbId : item.id);
  const poster = stored ? item.posterPath : item.poster_path;
  const backdrop = stored ? item.backdropPath : item.backdrop_path;
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const needed = seen && !(phone && poster);

  useEffect(() => {
    if (!needed) return;
    let active = true;
    getArtwork(type, id).then((result) => { if (active) setArtwork(result); });
    return () => { active = false; };
  }, [needed, type, id]);

  if (phone && poster) return { src: getImageUrl(poster, 'w342') };
  if (!artwork) return {};
  if (artwork.titled) return { src: getImageUrl(artwork.titled) };
  const src = getImageUrl(backdrop || poster);
  return artwork.logo ? { src, overlay: 'logo', logo: getImageUrl(artwork.logo) } : { src, overlay: 'text' };
}
