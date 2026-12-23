import { applyTheme } from './theme';

/** Fades out the loading coin (it lives in index.html) once a screen has something to show. */
export function hideLoader(): void {
  const loader = document.getElementById('loader');
  if (!loader || loader.classList.contains('gone')) return;
  const giveUp = Date.now() + 1500;
  const check = () => {
    // Screens start empty for a moment while they read your data.
    if (!document.querySelector('.scroller .app:not(.page-loading) > *') && Date.now() < giveUp) {
      requestAnimationFrame(check);
      return;
    }
    loader.classList.add('gone');
    applyTheme();
    window.setTimeout(() => loader.remove(), 140);
  };
  requestAnimationFrame(check);
}
