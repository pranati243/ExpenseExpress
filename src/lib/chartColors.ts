// Wrap-up chart colors. Checked with the dataviz palette validator against the card surface
// (#fffaf0): the three phase colors pass CVD and normal-vision separation; gold sits under
// 3:1 contrast, so its figures are always printed beside it in the legend.

import type { Phase } from '../db';

export const CHART = {
  accent: '#008c7c',
  accentLight: '#5fb3a9',
  track: '#d6e8e3',
  over: '#b5442e',
  grid: '#ebe2cf',
  axis: '#c9b892',
  ink: '#1b2a41',
  ink2: '#55627a',
  phase: { pre: '#c8961f', during: '#008c7c', post: '#c2462c' } as Record<Phase, string>,
  /** Text inside a filled block: near-black on gold, white on the darker two. */
  phaseText: { pre: '#1b2a41', during: '#ffffff', post: '#ffffff' } as Record<Phase, string>,
};
