import { useState } from 'react';
import { BusyCoin } from './LoadingCoin';
import { renderToPng, shareOrDownload } from '../lib/shareImage';

// Pieces shared by the trip wrap-up and the monthly wrap-up.

export function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`r-line ${strong ? 'strong' : ''}`}>
      <span>{k}</span>
      <i />
      <b>{v}</b>
    </div>
  );
}

export function Kpi({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <div className="stat">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
      {sub && <div className="s">{sub}</div>}
    </div>
  );
}

export function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="wrap-section">
      <div className="wrap-section-head">
        <h2>{title}</h2>
        {note && <span>{note}</span>}
      </div>
      {children}
    </section>
  );
}

export function ShareBlock({ name, target }: { name: string; target: React.RefObject<HTMLDivElement | null> }) {
  const [state, setState] = useState<'idle' | 'making' | 'ready' | 'error'>('idle');
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [msg, setMsg] = useState('');
  const fileName = `${name.replace(/[^\w-]+/g, '-').replace(/-+/g, '-').toLowerCase() || 'trip'}-wrapup.png`;

  async function make() {
    if (!target.current) return;
    setState('making');
    // Let the coin appear before the heavy work starts.
    await new Promise((r) => setTimeout(r, 60));
    try {
      setImage(await renderToPng(target.current, fileName));
      setState('ready');
    } catch {
      setState('error');
    }
  }

  async function share() {
    if (!image) return;
    const result = await shareOrDownload(image.file, image.url, `${name} wrap-up`);
    setMsg(result === 'downloaded' ? 'Saved to your downloads.' : result === 'shared' ? 'Shared.' : '');
  }

  return (
    <div className="share-block" data-noexport>
      {state === 'making' && <BusyCoin text="Printing your receipt…" />}
      {state === 'ready' && image ? (
        <>
          <img src={image.url} alt="Your wrap-up as an image" className="share-preview" />
          <button type="button" className="btn gold block" onClick={share}>
            Share or save image
          </button>
          <button type="button" className="link-btn" onClick={make}>
            Make it again
          </button>
          {msg && <div className="hint center">{msg}</div>}
        </>
      ) : (
        <>
          <button type="button" className="btn block" onClick={make} disabled={state === 'making'}>
            {state === 'making' ? 'Printing your receipt…' : 'Turn this into an image'}
          </button>
          {state === 'error' && <div className="error center">Couldn't make the image. Try again.</div>}
          <div className="hint center">Makes a picture of this page you can save to Photos or send to the group.</div>
        </>
      )}
    </div>
  );
}
