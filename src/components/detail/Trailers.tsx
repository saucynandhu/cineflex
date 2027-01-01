import { useEffect, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import { ExpandButton, SECTION_TITLE } from './SimilarGrid';
import { Video } from '../../types/tmdb';

const FIRST_SHOWN = 6;

export default function Trailers({ videos, onPlay }: { videos: Video[]; onPlay: (video: Video) => void }) {
  const [expanded, setExpanded] = useState(false);
  if (videos.length === 0) return null;
  return (
    <section>
      <h2 className={SECTION_TITLE}>Trailers & More</h2>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4">
        {videos.slice(0, expanded ? undefined : FIRST_SHOWN).map((video) => (
          <li key={video.id}>
            <button type="button" onClick={() => onPlay(video)} className="group block w-full text-left">
              <span className="relative block aspect-video overflow-hidden rounded bg-[#252525]">
                <img src={`https://i.ytimg.com/vi/${video.key}/mqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition-colors group-hover:bg-black/40">
                  <span className="btn-round h-11 w-11 bg-black/50"><Play size={20} fill="currentColor" className="translate-x-px" /></span>
                </span>
              </span>
              <span className="mt-2 line-clamp-2 text-sm font-semibold">{video.name}</span>
              <span className="text-xs text-white/60">{video.type}</span>
            </button>
          </li>
        ))}
      </ul>
      {videos.length > FIRST_SHOWN && <ExpandButton expanded={expanded} onToggle={() => setExpanded(!expanded)} />}
    </section>
  );
}

/** Plays one video over everything else. */
export function VideoDialog({ video, onClose }: { video: Video; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // A click on the dialog itself is a click next to the video.
      onClick={(event) => { if (event.target === ref.current) ref.current?.close(); }}
      // Escape closes only the video, not the title page under it.
      onKeyDown={(event) => event.stopPropagation()}
      aria-label={video.name}
      className="m-auto w-[min(1200px,100vw,160svh)] max-w-none overflow-visible bg-transparent p-0 text-white backdrop:bg-black/90"
    >
      <div className="mb-2 flex items-center justify-between gap-4 px-3">
        <p className="truncate font-semibold">{video.name}</p>
        <button type="button" onClick={() => ref.current?.close()} className="btn-round" aria-label="Close video"><X size={20} /></button>
      </div>
      <iframe
        src={`https://www.youtube.com/embed/${video.key}?autoplay=1&rel=0&playsinline=1`}
        title={video.name}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        className="block aspect-video w-full border-none bg-black"
      />
    </dialog>
  );
}
