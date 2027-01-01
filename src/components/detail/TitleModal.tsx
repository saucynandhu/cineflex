import { ReactNode, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { motion } from 'motion/react';

interface TitleModalProps {
  /** Changes with the title, so each one starts at the top. */
  titleKey: string;
  onClose: () => void;
  children: ReactNode;
}

/** The sheet a title opens in, on top of the page it was opened from. */
export default function TitleModal({ titleKey, onClose, children }: TitleModalProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    // Keeps the page from jumping sideways when its scrollbar goes away.
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = `${scrollbar}px`;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented) onCloseRef.current(); };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
      // The page behind is usable again only after this render.
      requestAnimationFrame(() => opener?.isConnected && opener.focus({ preventScroll: true }));
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    closeRef.current?.focus({ preventScroll: true });
  }, [titleKey]);

  return (
    <motion.div
      ref={scrollRef}
      role="dialog"
      aria-modal="true"
      aria-label="Title details"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="custom-scrollbar fixed inset-0 z-[70] overflow-y-auto overscroll-contain bg-black/70 md:px-8 md:py-8"
    >
      <motion.div
        initial={{ scale: 0.94, y: 24 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 12 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto min-h-full max-w-[900px] overflow-hidden bg-[#181818] shadow-[0_10px_60px_rgba(0,0,0,0.8)] md:min-h-[80vh] md:rounded-lg"
      >
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-[#181818]">
          <X size={22} />
        </button>
        {children}
      </motion.div>
    </motion.div>
  );
}
