import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useToastStore } from '../store/useToastStore';

const VISIBLE_MS = 5000;

export default function Toaster() {
  const { id, message, onUndo, dismiss } = useToastStore();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(dismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [id, message, dismiss]);

  return (
    <div role="status" className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[200] md:bottom-6 flex justify-center pointer-events-none">
      <AnimatePresence mode="popLayout">
        {message && (
          <motion.div
            key={id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto flex max-w-full items-center gap-4 rounded-md bg-white px-4 py-3 text-sm font-semibold text-black shadow-[0_8px_30px_rgba(0,0,0,0.6)]"
          >
            <span className="truncate">{message}</span>
            {onUndo && (
              <button
                type="button"
                onClick={() => { onUndo(); dismiss(); }}
                className="flex-none font-bold text-[#b90710] underline-offset-4 hover:underline focus-visible:outline-black"
              >
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
