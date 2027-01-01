import { useState } from 'react';
import { CardArt } from '../hooks/useCardArt';
import { cn } from '../lib/utils';

/** A card's picture with its title on it, however the title has to get there. */
export default function CardImage({ art, title }: { art: CardArt; title: string }) {
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const [logoFailed, setLogoFailed] = useState(false);

  if (art.src === undefined) return <span className="sr-only">{title}</span>;
  if (!art.src || state === 'failed') return <span className="card__fallback">{title}</span>;
  return (
    <>
      <img
        className={cn('card__image', state === 'loaded' && 'is-loaded')}
        src={art.src}
        alt={title}
        loading="lazy"
        decoding="async"
        onLoad={() => setState('loaded')}
        onError={() => setState('failed')}
      />
      {art.overlay && (
        <span className="card__title-overlay" aria-hidden>
          {art.overlay === 'logo' && !logoFailed
            ? <img src={art.logo} alt="" onError={() => setLogoFailed(true)} />
            : <span>{title}</span>}
        </span>
      )}
    </>
  );
}
