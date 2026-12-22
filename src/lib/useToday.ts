import { useSyncExternalStore } from 'react';
import { todayISO } from './dates';

// iPhone resumes the app rather than restarting it, so "today" has to be checked again when it comes back.
function subscribe(onChange: () => void): () => void {
  document.addEventListener('visibilitychange', onChange);
  window.addEventListener('pageshow', onChange);
  const timer = window.setInterval(onChange, 60_000);
  return () => {
    document.removeEventListener('visibilitychange', onChange);
    window.removeEventListener('pageshow', onChange);
    window.clearInterval(timer);
  };
}

/** Today's date, kept right overnight. Redraws only when it changes. */
export const useToday = (): string => useSyncExternalStore(subscribe, todayISO);

/** The current hour (0–23), kept right the same way. */
export const useHour = (): number => useSyncExternalStore(subscribe, () => new Date().getHours());
