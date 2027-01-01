import { createContext, useContext } from 'react';

/** True while a title is open on top of the page, so the page can stop its own video. */
export const OverlayContext = createContext(false);
export const useOverlayOpen = () => useContext(OverlayContext);
