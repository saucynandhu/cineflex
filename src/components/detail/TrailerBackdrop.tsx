import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { cn } from '../../lib/utils';

const YOUTUBE_ORIGIN = 'https://www.youtube.com';
/** YouTube shows its title bar briefly when playback starts; wait it out. */
const REVEAL_DELAY_MS = 3500;
const PLAYING = 1;

/** Trailers are for larger screens, and skipped for reduced motion or data saving. */
export function canPlayTrailer(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return window.matchMedia('(min-width: 768px)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    && !connection?.saveData;
}

/**
 * Muted trailer behind the title. It stays hidden until YouTube reports that
 * it is really playing, so a blocked or removed video just leaves the artwork.
 */
export default function TrailerBackdrop({ videoKey }: { videoKey: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(true);

  const send = (message: object) =>
    iframeRef.current?.contentWindow?.postMessage(JSON.stringify(message), YOUTUBE_ORIGIN);

  useEffect(() => {
    let timer: number | undefined;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== YOUTUBE_ORIGIN || event.source !== iframeRef.current?.contentWindow) return;
      try {
        const state = JSON.parse(event.data)?.info?.playerState;
        if (state === PLAYING && timer === undefined) {
          timer = window.setTimeout(() => setVisible(true), REVEAL_DELAY_MS);
        }
      } catch {
        // Not a player message
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearTimeout(timer);
    };
  }, []);

  const toggleSound = () => {
    send({ event: 'command', func: muted ? 'unMute' : 'mute', args: [] });
    setMuted(!muted);
  };

  const params = new URLSearchParams({
    autoplay: '1', mute: '1', loop: '1', playlist: videoKey, controls: '0', rel: '0', playsinline: '1',
    enablejsapi: '1', iv_load_policy: '3', disablekb: '1', fs: '0', origin: window.location.origin,
  });

  return (
    <>
      <div className={cn('pointer-events-none absolute inset-x-0 bottom-0.5 top-0 overflow-hidden transition-opacity duration-1000', visible ? 'opacity-100' : 'opacity-0')}>
        {/* Covers the area at 16:9, slightly enlarged to push YouTube's edges out of view */}
        <iframe
          ref={iframeRef}
          title="Trailer"
          tabIndex={-1}
          aria-hidden
          src={`${YOUTUBE_ORIGIN}/embed/${videoKey}?${params}`}
          allow="autoplay; encrypted-media"
          onLoad={() => send({ event: 'listening', id: videoKey, channel: 'widget' })}
          className="absolute left-1/2 top-1/2 border-none"
          style={{ width: 'max(100%, 160svh)', aspectRatio: '16 / 9', transform: 'translate(-50%, -50%) scale(1.3)' }}
        />
      </div>
      {visible && (
        <button
          type="button"
          onClick={toggleSound}
          className="btn btn-icon absolute bottom-24 right-12 z-20"
          aria-label={muted ? 'Turn trailer sound on' : 'Mute trailer'}
        >
          {muted ? <VolumeX size={22} /> : <Volume2 size={22} />}
        </button>
      )}
    </>
  );
}
