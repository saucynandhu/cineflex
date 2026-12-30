import { motion } from 'motion/react';

/** Shown while a page's code downloads. Fades in late so quick loads don't flash. */
export default function LoadingScreen() {
  return (
    <motion.div
      role="status"
      aria-label="Loading"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.35, duration: 0.3 }}
      className="flex min-h-screen flex-col items-center justify-center gap-6"
    >
      <span className="select-none text-5xl font-black tracking-tighter text-[#E50914] md:text-7xl">CINEFLEX</span>
      <span className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
            className="h-2 w-2 rounded-full bg-[#E50914]"
          />
        ))}
      </span>
    </motion.div>
  );
}
