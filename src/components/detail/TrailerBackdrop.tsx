import { MouseEvent, useEffect, useRef, useState } from 'react';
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
export default function TrailerBackdrop({ videoKey, paused = false, onPlaying, soundClassName }: {
  videoKey: string;
  paused?: boolean;
  onPlaying?: () => void;
  /** Places the sound button. */
  soundClassName?: string;
}) {
  const onPlayingRef = useRef(onPlaying);
  onPlayingRef.current = onPlaying;
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [started, setStarted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(true);

  const send = (message: object) =>
    iframeRef.current?.contentWindow?.postMessage(JSON.stringify(message), YOUTUBE_ORIGIN);

  useEffect(() => {
    const onMessage = (event: globalThis.MessageEvent) => {
      if (event.origin !== YOUTUBE_ORIGIN || event.source !== iframeRef.current?.contentWindow) return;
      try {
        if (JSON.parse(event.data)?.info?.playerState === PLAYING) setStarted(true);
      } catch {
        // Not a player message
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // YouTube shows its controls whenever playback starts, also after a pause.
  useEffect(() => {
    if (!started) return;
    send({ event: 'command', func: paused ? 'pauseVideo' : 'playVideo', args: [] });
    if (paused) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVisible(true);
      onPlayingRef.current?.();
    }, REVEAL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [started, paused]);

  const toggleSound = (event: MouseEvent) => {
    // The button can sit inside a link.
    event.preventDefault();
    event.stopPropagation();
    send({ event: 'command', func: muted ? 'unMute' : 'mute', args: [] });
    setMuted(!muted);
  };

  const params = new URLSearchParams({
    autoplay: '1', mute: '1', loop: '1', playlist: videoKey, controls: '0', rel: '0', playsinline: '1',
    enablejsapi: '1', iv_load_policy: '3', disablekb: '1', fs: '0', origin: window.location.origin,
  });

  return (
    <>
      <div className={cn('pointer-events-none absolute inset-0 overflow-hidden [container-type:size] transition-opacity duration-1000', visible ? 'opacity-100' : 'opacity-0')}>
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
          style={{ width: 'max(100cqw, 177.78cqh)', aspectRatio: '16 / 9', transform: 'translate(-50%, -50%) scale(1.3)' }}
        />
      </div>
      {visible && (
        <button
          type="button"
          onClick={toggleSound}
          className={cn('btn-round absolute z-20', soundClassName)}
          aria-label={muted ? 'Turn trailer sound on' : 'Mute trailer'}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      )}
    </>
  );
}
