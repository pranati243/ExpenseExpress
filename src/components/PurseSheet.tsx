import { motion } from 'motion/react';
import { useState } from 'react';
import type { Profile } from '../db';
import { formatShort } from '../lib/dates';
import { formatINR, parseINR } from '../lib/money';
import { movePurse, purseTotal, type PurseLink } from '../lib/purse';
import { CloseIcon, PouchIcon } from './icons';
import Sheet from './Sheet';

/** Emergency money kept apart from everything else. The amount stays hidden until you ask for it. */
export default function PurseSheet({ profile, bank, cash, onClose, onDone }: { profile: Profile; bank: number; cash: number | null; onClose: () => void; onDone: (message: string, undo: () => Promise<void>) => void }) {
  const [shown, setShown] = useState(false);
  const [mode, setMode] = useState<'in' | 'out'>('in');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [link, setLink] = useState<PurseLink>('none');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const total = purseTotal(profile);
  const moves = (profile.purse ?? []).slice().sort((a, b) => b.createdAt - a.createdAt);

  const links: { id: PurseLink; label: string }[] = [
    { id: 'none', label: mode === 'in' ? 'Kept separately' : 'I used it' },
    { id: 'bank', label: mode === 'in' ? 'From my bank' : 'To my bank' },
    ...(cash !== null ? [{ id: 'cash' as const, label: mode === 'in' ? 'From my cash' : 'To my cash' }] : []),
  ];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const v = parseINR(amount);
    if (!v) return setError('Enter an amount.');
    if (mode === 'out' && v > total) return setError("There isn't that much in your purse.");
    if (mode === 'in' && link !== 'none' && v > (link === 'cash' ? (cash ?? 0) : bank)) return setError(`You don't have that much in ${link === 'cash' ? 'cash' : 'your bank'}.`);
    if (busy) return;
    setBusy(true);
    const undo = await movePurse(mode === 'in' ? v : -v, link, note.trim());
    onDone(mode === 'in' ? 'Tucked away' : 'Taken out', undo);
  }

  return (
    <Sheet label="Secret purse" onClose={onClose} onSubmit={save}>
      <div className="sheet-head">
        <h2>Secret purse</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <CloseIcon size={20} />
        </button>
      </div>
      <div className="form">
        <button type="button" className="purse-hero" onClick={() => setShown((s) => !s)} aria-label={shown ? 'Hide the amount' : 'Show the amount'}>
          <PouchIcon size={46} />
          <span>
            <b className="num">{shown ? formatINR(total) : '₹ • • • •'}</b>
            <small>{shown ? 'Tap to hide' : 'Tap to show'}</small>
          </span>
        </button>
        <p className="hint" style={{ margin: 0 }}>
          For emergencies only. It isn't counted in your balance, free money, goals or wrap-ups.
        </p>

        <div className="tabs" role="tablist">
          {(['in', 'out'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              className="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError('');
              }}
            >
              {mode === m && <motion.span layoutId="purse-pill" layoutDependency={mode} className="tab-pill" />}
              {m === 'in' ? 'Put in' : 'Take out'}
            </button>
          ))}
        </div>
        <label className="amount-big">
          <span>₹</span>
          <input inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Purse amount" />
        </label>
        <div className="field">
          <span className="field-label">{mode === 'in' ? 'Where is it from?' : 'Where is it going?'}</span>
          <div className="chips">
            {links.map((l) => (
              <button key={l.id} type="button" className="chip" style={{ paddingLeft: 14 }} aria-pressed={link === l.id} onClick={() => setLink(l.id)}>
                {l.label}
              </button>
            ))}
          </div>
          <div className="hint">
            {link === 'none' ? 'Your balance stays as it is.' : `Your ${link === 'cash' ? 'cash' : 'bank'} goes ${mode === 'in' ? 'down' : 'up'} by this much. It's not counted as ${mode === 'in' ? 'a spend' : 'money in'}.`}
          </div>
        </div>
        <label className="field">
          <span>Note (optional)</span>
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={mode === 'in' ? 'In the blue diary' : 'Doctor visit'} autoComplete="off" maxLength={60} />
        </label>
        {error && <div className="error">{error}</div>}
        <button type="submit" className="btn gold block" disabled={busy}>
          {mode === 'in' ? 'Tuck it away' : 'Take it out'}
        </button>

        {shown && moves.length > 0 && (
          <div className="field">
            <span className="field-label">History</span>
            <div className="ledger">
              {moves.map((m) => (
                <div className="pay-row" key={m.id}>
                  <span>
                    <b className={`num ${m.amount > 0 ? 'plus' : ''}`}>
                      {m.amount > 0 ? '+' : '−'}
                      {formatINR(Math.abs(m.amount))}
                    </b>
                    <small>
                      {formatShort(m.date)}
                      {m.note ? ` · ${m.note}` : ''}
                    </small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}
