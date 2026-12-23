// Wrap-up chart colors. Checked with the dataviz palette validator against the card surface
// (#ffffff) in light mode: the three phase colors pass CVD and normal-vision separation; gold sits under
// 3:1 contrast, so its figures are always printed beside it in the legend.

import type { Phase } from '../db';

// The values live in styles.css, so they follow light and dark.
export const CHART = {
  accent: 'var(--accent-fill)',
  accentLight: 'var(--chart-light)',
  track: 'var(--track)',
  over: 'var(--chart-over)',
  grid: 'var(--chart-grid)',
  axis: 'var(--line-strong)',
  ink: 'var(--ink)',
  ink2: 'var(--ink-soft)',
  phase: { pre: 'var(--chart-pre)', during: 'var(--accent-fill)', post: 'var(--stamp-fill)' } as Record<Phase, string>,
  /** Text inside a filled block: near-black on gold, white on the darker two. */
  phaseText: { pre: '#141413', during: '#ffffff', post: '#ffffff' } as Record<Phase, string>,
};
