import { motion } from 'motion/react';
import { useState } from 'react';
import { db } from '../db';
import { moveCash, setCash, startCash } from '../lib/cashStore';
import { formatINR, parseINR, toInputString } from '../lib/money';
import { CloseIcon } from './icons';
import Sheet from './Sheet';

type Mode = 'toCash' | 'toBank' | 'count';

/** Cash next to your bank money: start tracking it, move money between the two, or correct it after a count. */
export default function CashSheet({ bank, cash, onClose, onDone }: { bank: number; cash: number | null; onClose: () => void; onDone: (message: string, undo?: () => Promise<void>) => void }) {
  const [mode, setMode] = useState<Mode>('toCash');
  const [amount, setAmount] = useState('');
  const [included, setIncluded] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const starting = cash === null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const v = parseINR(amount);
    if (v === null) return setError('Enter an amount.');
    if (busy) return;
    if (starting) {
      setBusy(true);
      await startCash(v, included);
      return onDone(`${formatINR(v)} cash added`);
    }
    if (mode === 'count') {
      setBusy(true);
      await setCash(v, cash);
      return onDone(`Cash set to ${formatINR(v)}`);
    }
    if (!v) return setError('Enter an amount.');
    const from = mode === 'toCash' ? bank : cash;
    if (v > from) return setError(`There's only ${formatINR(Math.max(0, from))} ${mode === 'toCash' ? 'in your bank' : 'in cash'}.`);
    setBusy(true);
    const id = await moveCash(mode, v);
    onDone(mode === 'toCash' ? `${formatINR(v)} moved to cash` : `${formatINR(v)} moved to your bank`, async () => {
      await db.incomes.delete(id);
    });
  }

  return (
    <Sheet label="Cash" onClose={onClose} onSubmit={save}>
      <div className="sheet-head">
        <h2>{starting ? 'Add your cash' : 'Cash'}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <CloseIcon size={20} />
        </button>
      </div>
      <div className="form">
        {!starting && (
          <>
            <div className="owe-card">
              <div className="owe-half">
                <span className="k">Bank</span>
                <b className="num cash-fig">{formatINR(bank)}</b>
              </div>
              <div className="owe-half">
                <span className="k">Cash</span>
                <b className="num cash-fig">{formatINR(cash)}</b>
              </div>
            </div>
            <div className="tabs" role="tablist">
              {(
                [
                  ['toCash', 'Took out'],
                  ['toBank', 'Deposited'],
                  ['count', 'Count it'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={mode === id}
                  onClick={() => {
                    setMode(id);
                    setError('');
                  }}
                >
                  {mode === id && <motion.span layoutId="cash-pill" className="tab-pill" />}
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
        <span className="field-label">{starting || mode === 'count' ? 'How much cash do you have right now?' : mode === 'toCash' ? 'How much did you take out of the bank?' : 'How much did you put in the bank?'}</span>
        <label className="amount-big">
          <span>₹</span>
          <input inputMode="decimal" placeholder={mode === 'count' && cash ? toInputString(cash) : '0'} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Cash amount" autoFocus />
        </label>
        {starting && (
          <label className="toggle-row">
            <span>
              <b>Already part of my {formatINR(bank)}</b>
              <small>{included ? "Your total stays the same. This much of it is now cash." : 'Leave this off if the cash is on top of it.'}</small>
            </span>
            <input type="checkbox" className="switch" aria-label="Already part of my balance" checked={included} onChange={(e) => setIncluded(e.target.checked)} />
          </label>
        )}
        <div className="hint">
          {starting
            ? 'From now on, spends you mark as Cash come out of this. UPI and Card come out of your bank. What you logged before stays as it is.'
            : mode === 'count'
              ? "The difference is saved as a correction, so it won't count as income or spending."
              : "Your total stays the same, so this isn't counted as a spend or money in."}
        </div>
        {error && <div className="error">{error}</div>}
        <button type="submit" className="btn gold block" disabled={busy}>
          {starting ? 'Start tracking cash' : mode === 'count' ? 'Set my cash' : mode === 'toCash' ? 'Move to cash' : 'Move to bank'}
        </button>
      </div>
    </Sheet>
  );
}
