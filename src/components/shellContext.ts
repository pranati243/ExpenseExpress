import { createContext, useContext, type RefObject } from 'react';

export interface ShellNodes {
  /** The part of the screen that scrolls. The page itself never does. */
  scroller: RefObject<HTMLDivElement | null>;
  /** Sits on top of the tab bar (or the bottom of the screen): coin button and toasts. */
  dock: HTMLDivElement;
  /** Covers the whole screen: sheets, falling coins, the update bar. */
  overlay: HTMLDivElement;
}

export const ShellContext = createContext<ShellNodes | null>(null);

export function useShell(): ShellNodes {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error('Must be used inside Shell');
  return shell;
}
