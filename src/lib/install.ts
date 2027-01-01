import { useSyncExternalStore } from 'react';

/** Chrome and Edge announce that the site can be installed; other browsers only offer a menu item. */
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}

let installEvent: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== 'undefined') {
  // Fires once, early, so it is caught here rather than in a component.
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installEvent = event as InstallEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    notify();
  });
}

const isStandalone = () => installed
  || window.matchMedia('(display-mode: standalone)').matches
  || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** True when running as an installed app, so there is nothing left to offer. */
export const useInstalled = () => useSyncExternalStore(subscribe, isStandalone);

/** True inside our own Mac or Android app, which adds its name to the browser's. */
export const isNativeApp = (userAgent = navigator.userAgent) => userAgent.includes('CineflexApp/');

export function installHelp(userAgent: string, touchPoints = 0): string {
  const isSafari = /Safari/.test(userAgent) && !/Chrome|Chromium|CriOS|FxiOS|Edg/.test(userAgent);
  // iPads call themselves Macs, but have a touch screen.
  if (/iPhone|iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)) return 'Tap Share, then Add to Home Screen';
  if (/Macintosh/.test(userAgent) && isSafari) return 'In the menu bar, choose File, then Add to Dock';
  if (/Android/.test(userAgent)) return 'Open the browser menu, then tap Install app';
  return 'Open Cineflex in Chrome or Edge, then choose Install in its menu';
}

/** Opens the browser's install window, or returns how to do it by hand. */
export async function install(): Promise<string | null> {
  if (!installEvent) return installHelp(navigator.userAgent, navigator.maxTouchPoints);
  const event = installEvent;
  // An event can only be used once.
  installEvent = null;
  await event.prompt();
  return null;
}
