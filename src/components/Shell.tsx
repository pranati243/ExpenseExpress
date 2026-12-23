import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router';
import { hideLoader } from '../lib/loader';
import { useProfile } from '../lib/useProfile';
import { ShellContext, useShell } from './shellContext';
import TabBar from './TabBar';
import { TAB_PATHS } from './tabPaths';

/**
 * The app's frame: a scrolling area with the tab bar below it.
 * Nothing here uses position: fixed. On iPhone, fixed elements can be placed against
 * different screen heights, which left the tab bar floating on top of the coin button.
 */
export default function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const profile = useProfile();
  const scroller = useRef<HTMLDivElement>(null);
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  const tabs = Boolean(profile) && TAB_PATHS.includes(pathname);

  useEffect(() => {
    if (profile !== undefined) hideLoader();
  }, [profile]);

  // iPhone can leave the page pushed up after the keyboard closes.
  useEffect(() => {
    const settle = () => {
      window.setTimeout(() => {
        if (!document.activeElement?.matches('input, select, textarea')) window.scrollTo(0, 0);
      }, 60);
    };
    document.addEventListener('focusout', settle);
    return () => document.removeEventListener('focusout', settle);
  }, []);

  return (
    <div className={`shell ${tabs ? 'has-tabs' : ''}`}>
      <div className="scroller" ref={scroller}>
        {dock && overlay && <ShellContext value={{ scroller, dock, overlay }}>{children}</ShellContext>}
      </div>
      <div className="dock" ref={setDock} />
      {tabs && <TabBar onReselect={() => scroller.current?.scrollTo({ top: 0, behavior: 'smooth' })} />}
      <div className="overlay" ref={setOverlay} />
    </div>
  );
}

export function Dock({ children }: { children: ReactNode }) {
  return createPortal(children, useShell().dock);
}

export function Overlay({ children }: { children: ReactNode }) {
  return createPortal(children, useShell().overlay);
}
