import { PointerEvent, useEffect, useRef, useState } from 'react';

/** A trailer is heavy, so it waits until the mouse has clearly settled. */
const REST_MS = 700;
/** How long after the last scroll movement a card under the mouse may open. */
const SCROLL_QUIET_MS = 150;

let lastScroll = -Infinity;
if (typeof window !== 'undefined') {
  // Capture also catches rows and pop-ups that scroll on their own.
  window.addEventListener('scroll', () => { lastScroll = performance.now(); }, { capture: true, passive: true });
}

/** Whether the mouse is on a card, and whether it has stayed there. Touch has no hover, so it never counts. */
export function useCardHover() {
  const [hovered, setHovered] = useState(false);
  const [rested, setRested] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const open = () => {
    // Cards that slide under a still mouse while the page scrolls stay closed until it stops.
    const wait = lastScroll + SCROLL_QUIET_MS - performance.now();
    if (wait > 0) {
      timer.current = window.setTimeout(open, wait);
      return;
    }
    setHovered(true);
    timer.current = window.setTimeout(() => setRested(true), REST_MS);
  };

  return {
    hovered,
    rested,
    hoverProps: {
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType === 'mouse') open();
      },
      onPointerLeave: () => {
        window.clearTimeout(timer.current);
        setHovered(false);
        setRested(false);
      },
    },
  };
}
