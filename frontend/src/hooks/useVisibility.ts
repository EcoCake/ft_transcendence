import { useSyncExternalStore } from 'react';

//true while the browser tab is in front. a chat must not mark messages read (and show the sender "Seen")
//while you are in another tab or the window is minimized
const subscribeVisibility = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
};
export const usePageVisible = () =>
  useSyncExternalStore(subscribeVisibility, () => document.visibilityState === 'visible');

//tailwinds sm breakpoint. below it the chat dock only shows the newest window, the others are hidden
const DESKTOP_QUERY = '(min-width: 640px)';
const subscribeDesktop = (onChange: () => void) => {
  const mql = window.matchMedia(DESKTOP_QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
};
export const useIsDesktop = () =>
  useSyncExternalStore(subscribeDesktop, () => window.matchMedia(DESKTOP_QUERY).matches);
