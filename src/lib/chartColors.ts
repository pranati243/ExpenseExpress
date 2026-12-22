// Wrap-up chart colors. Checked with the dataviz palette validator against the card surface
// (#ffffff): the three phase colors pass CVD and normal-vision separation; gold sits under
// 3:1 contrast, so its figures are always printed beside it in the legend.

import type { Phase } from '../db';

export const CHART = {
  accent: '#2743e8',
  accentLight: '#93a3f6',
  track: '#e2e7ff',
  over: '#d93a1f',
  grid: '#e8e8e3',
  axis: '#bdbdb5',
  ink: '#141413',
  ink2: '#55554f',
  phase: { pre: '#c98a00', during: '#2743e8', post: '#d93a1f' } as Record<Phase, string>,
  /** Text inside a filled block: near-black on gold, white on the darker two. */
  phaseText: { pre: '#141413', during: '#ffffff', post: '#ffffff' } as Record<Phase, string>,
};
