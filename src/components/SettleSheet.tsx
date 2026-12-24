import { useState } from 'react';
import type { Trip } from '../db';
import { personName, settleUpWith, type PersonBalance } from '../lib/ledger';
import { formatINR } from '../lib/money';
import { initials } from '../lib/people';
import { lastWalletKey } from '../lib/prefs';
import { CategoryIcon, CloseIcon, WalletIcon } from './icons';
import Sheet from './Sheet';

interface Props {
  trip: Trip;
  balance: PersonBalance;
  onClose: () => void;
  onDone: (message: string, undo: Awaited<ReturnType<typeof settleUpWith>>) => void;
}

/** Clears everything open with one buddy; amounts owed both ways cancel out first. */
export default function SettleSheet({ trip, balance, onClose, onDone }: Props) {
  const name = personName(trip, balance.personId);
  const remembered = localStorage.getItem(lastWalletKey(trip.id));
  const [walletId, setWalletId] = useState<string | undefined>(trip.wallets.find((w) => w.id === remembered)?.id ?? trip.wallets[0]?.id);
  const [busy, setBusy] = useState(false);

  const net = balance.net;
  const cancels = Math.min(balance.youOwe, balance.theyOwe);
  const headline = net > 0 ? `${name} pays you ${formatINR(net)}` : net < 0 ? `You pay ${name} ${formatINR(-net)}` : 'It cancels out exactly';

  async function confirm(letGo = false) {
    if (busy) return;
    setBusy(true);
    const record = await settleUpWith(trip, balance.personId, net !== 0 ? walletId : undefined, letGo);
    const msg = letGo ? `Let go of ${formatINR(net)} from ${name}` : net > 0 ? `Settled with ${name}: got ${formatINR(net)}` : net < 0 ? `Settled with ${name}: paid ${formatINR(-net)}` : `Settled with ${name}`;
    onDone(msg, record);
  }

  return (
    <Sheet label={`Settle up with ${name}`} onClose={onClose}>
      <div className="sheet-head">
        <h2>Settle up</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <CloseIcon size={20} />
        </button>
      </div>

      <div className="settle-card">
        <span className="avatar big">{initials(name)}</span>
        <div className="settle-lines">
          {balance.theyOwe > 0 && (
            <div className="outcome-line in">
              <span>{name} owes you</span>
              <b className="num">{formatINR(balance.theyOwe)}</b>
            </div>
          )}
          {balance.youOwe > 0 && (
            <div className="outcome-line out">
              <span>You owe {name}</span>
              <b className="num">{formatINR(balance.youOwe)}</b>
            </div>
          )}
          {cancels > 0 && (
            <div className="outcome-line muted">
              <span>Cancels out</span>
              <b className="num">−{formatINR(cancels)}</b>
            </div>
          )}
        </div>
      </div>
      <div className="settle-headline">{headline}</div>

      <div className="form">
        {net !== 0 && trip.wallets.length > 0 && (
          <div className="field">
            <span className="field-label">{net > 0 ? 'Money goes into' : 'Paid from'}</span>
            <div className="chips">
              {trip.wallets.map((w) => (
                <button type="button" key={w.id} className="chip" aria-pressed={walletId === w.id} onClick={() => setWalletId(w.id)}>
                  <WalletIcon kind={w.kind} size={18} />
                  {w.name}
                </button>
              ))}
            </div>
          </div>
        )}
        {balance.youOwe > 0 && <div className="hint">The {formatINR(balance.youOwe)} you owed gets added to your spending.</div>}
        <button type="button" className="btn gold block" onClick={() => confirm()} disabled={busy}>
          Mark all settled
        </button>
        {net > 0 && (
          <>
            <button type="button" className="btn love block" onClick={() => confirm(true)} disabled={busy}>
              <CategoryIcon icon="heart" size={22} /> Let it go
            </button>
            <div className="hint center">For when {formatINR(net)} isn't worth asking for. No money comes in, and what you paid counts as your own spending.</div>
          </>
        )}
      </div>
    </Sheet>
  );
}
