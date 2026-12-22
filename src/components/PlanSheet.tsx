import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { useState } from 'react';
import { db, type Profile } from '../db';
import { formatINR, parseINR, toInputString } from '../lib/money';
import { expectedIncome, monthlyAutopays } from '../lib/monthly';
import { CloseIcon } from './icons';

/** "₹10,000 comes in, spend at most ₹6,000, save the rest." */
export default function PlanSheet({ profile, onClose, onDone }: { profile: Profile; onClose: () => void; onDone: (m: string) => void }) {
  const rules = useLiveQuery(() => db.recurring.toArray(), []);
  const [limit, setLimit] = useState(profile.spendLimit ? toInputString(profile.spendLimit) : '');
  const income = rules ? expectedIncome(rules) : 0;
  const autopays = rules ? monthlyAutopays(rules) : 0;
  const value = parseINR(limit);
  const save = income && value !== null ? income - value : null;

  async function apply() {
    await db.profile.update('me', { spendLimit: value && value > 0 ? value : undefined });
    onDone(value ? `Monthly limit set to ${formatINR(value)}` : 'Monthly limit removed');
  }

  return (
    <>
      <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        className="sheet"
        role="dialog"
        aria-label="Monthly plan"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
      >
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>Monthly plan</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="form">
          <div className="plan-flow">
            <div>
              <span>Comes in each month</span>
              <b className="num">{income ? formatINR(income) : 'Not set'}</b>
            </div>
            <div className="plan-arrow" aria-hidden="true" />
            <div>
              <span>Spend at most</span>
              <label className="money-input">
                <input className="input" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="6000" aria-label="Monthly spending limit" autoFocus />
              </label>
            </div>
            <div className="plan-arrow" aria-hidden="true" />
            <div className={save !== null && save < 0 ? 'over' : 'good'}>
              <span>{save !== null && save < 0 ? 'More than comes in by' : 'Save'}</span>
              <b className="num">{save !== null ? formatINR(Math.abs(save)) : '—'}</b>
            </div>
          </div>

          {income > 0 && (
            <div className="chips">
              {[0.5, 0.6, 0.7, 0.8].map((f) => (
                <button type="button" key={f} className="chip" onClick={() => setLimit(toInputString(Math.round((income * f) / 100) * 100))}>
                  Spend {f * 100}%
                </button>
              ))}
            </div>
          )}

          <div className="hint">
            The limit covers everyday spending, including autopays{autopays ? ` (${formatINR(autopays)} a month right now)` : ''}. Trips stay separate.
            {!income && ' Add your monthly money in from Settings to see how much you save.'}
          </div>

          <div className="sheet-actions">
            {profile.spendLimit && (
              <button type="button" className="btn ghost" onClick={() => setLimit('')}>
                No limit
              </button>
            )}
            <button type="button" className="btn gold" onClick={apply} disabled={limit.trim() !== '' && value === null}>
              {value ? 'Save plan' : 'Save without a limit'}
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
