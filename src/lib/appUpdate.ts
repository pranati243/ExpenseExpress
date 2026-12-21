// Keeps the installed app current. The offline worker swaps in a new version as soon as it
// finds one, but the open page keeps running the old code until it reloads. On iPhone the
// Home Screen app is usually resumed rather than restarted, so without this it can stay on
// an old version for a long time.

import { useSyncExternalStore } from 'react';

let updateReady = false;
const listeners = new Set<() => void>();

function setReady() {
  updateReady = true;
  listeners.forEach((l) => l());
}

/** True when a newer version has taken over but this page couldn't reload without losing what you're typing. */
export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => updateReady,
  );
}

export function reloadNow(): void {
  window.location.reload();
}

/** Something is half-filled in: an open sheet (log a spend, IOU, settle up, backup…) or a trip form. */
function busy(): boolean {
  return Boolean(document.querySelector('.sheet') || location.hash.includes('/new') || location.hash.endsWith('/edit'));
}

export function startUpdateChecks(): void {
  if (!('serviceWorker' in navigator)) return;
  // On a first install the worker takes control too; that isn't an update, so don't reload for it.
  const hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (busy()) setReady();
    else reloadNow();
  });

  const check = () => {
    if (!navigator.onLine) return;
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => reg?.update())
      .catch(() => {});
  };

  // Look for a new version whenever the app is opened or brought back, and every half hour while open.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
  window.addEventListener('load', check);
  window.setInterval(check, 30 * 60 * 1000);
}
