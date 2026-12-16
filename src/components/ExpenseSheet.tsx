import { motion } from 'motion/react';
import { useState } from 'react';
import { db, newId, type Expense, type Phase, type Trip } from '../db';
import { PHASE_LABEL, phaseForDate } from '../lib/calc';
import { CATEGORIES, type CategoryId } from '../lib/categories';
import { todayISO } from '../lib/dates';
import { parseINR, toInputString } from '../lib/money';
import { CategoryIcon, CloseIcon, TrashIcon, WalletIcon } from './icons';

interface Props {
  trip: Trip;
  expense?: Expense;
  onClose: () => void;
  onSaved: (isNew: boolean) => void;
}

const lastWalletKey = (tripId: string) => `ee:lastWallet:${tripId}`;
const PHASES: Phase[] = ['pre', 'during', 'post'];

export default function ExpenseSheet({ trip, expense, onClose, onSaved }: Props) {
  const isNew = !expense;
  const rememberedWallet = localStorage.getItem(lastWalletKey(trip.id));
  const defaultWallet = trip.wallets.find((w) => w.id === rememberedWallet)?.id ?? trip.wallets[0]?.id;

  const [amount, setAmount] = useState(expense ? toInputString(expense.amount) : '');
  const [category, setCategory] = useState<CategoryId>(expense?.category ?? 'food');
  const [date, setDate] = useState(expense?.date ?? todayISO());
  const [walletId, setWalletId] = useState<string | undefined>(expense?.walletId ?? defaultWallet);
  const [note, setNote] = useState(expense?.note ?? '');
  const [override, setOverride] = useState<Phase | undefined>(expense?.phaseOverride);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const autoPhase = phaseForDate(trip, date);
  const phase = override ?? autoPhase;

  function pickPhase(p: Phase) {
    setOverride(p === autoPhase ? undefined : p);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const paise = parseINR(amount);
    if (!paise || paise <= 0) return setError('Enter how much you spent.');
    if (!date) return setError('Pick a date.');

    const record: Expense = {
      id: expense?.id ?? newId(),
      tripId: trip.id,
      amount: paise,
      category,
      date,
      phaseOverride: override === autoPhase ? undefined : override,
      note: note.trim(),
      walletId,
      createdAt: expense?.createdAt ?? Date.now(),
    };
    await db.expenses.put(record);
    if (walletId) localStorage.setItem(lastWalletKey(trip.id), walletId);
    onSaved(isNew);
  }

  async function remove() {
    if (!expense) return;
    await db.expenses.delete(expense.id);
    onClose();
  }

  return (
    <>
      <motion.div
        className="sheet-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.form
        className="sheet"
        role="dialog"
        aria-label={isNew ? 'Add expense' : 'Edit expense'}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        onSubmit={save}
        noValidate
      >
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>{isNew ? 'Log a spend' : 'Edit spend'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="form">
          <label className="amount-big">
            <span>₹</span>
            <input
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError('');
              }}
              aria-label="Amount in rupees"
              autoFocus={isNew}
            />
          </label>

          <div className="field">
            <span className="field-label">Category</span>
            <div className="cat-grid">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  className="cat-tile"
                  style={{ '--c': c.color } as React.CSSProperties}
                  aria-pressed={category === c.id}
                  onClick={() => setCategory(c.id)}
                >
                  <span className="cat-dot">
                    <CategoryIcon id={c.id} size={20} />
                  </span>
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {trip.wallets.length > 0 && (
            <div className="field">
              <span className="field-label">Paid from</span>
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

          <label className="field">
            <span>Date</span>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <div className="field">
            <div className="phase-note">
              <span className="field-label">Counts as</span>
              {override && (
                <button type="button" className="link-btn" style={{ fontSize: 12.5 }} onClick={() => setOverride(undefined)}>
                  Reset to date ({PHASE_LABEL[autoPhase]})
                </button>
              )}
            </div>
            <div className="tabs small" role="tablist">
              {PHASES.map((p) => (
                <button type="button" key={p} role="tab" className="tab" aria-selected={phase === p} onClick={() => pickPhase(p)}>
                  {phase === p && <motion.span layoutId="phase-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                  {PHASE_LABEL[p]}
                </button>
              ))}
            </div>
          </div>

          <label className="field">
            <span>Note</span>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Shack dinner at Baga" autoComplete="off" />
          </label>

          {error && <div className="error">{error}</div>}

          {confirmDelete ? (
            <div className="confirm">
              <p>Delete this expense? This can't be undone.</p>
              <div className="row">
                <button type="button" className="btn ghost" onClick={() => setConfirmDelete(false)}>
                  Keep
                </button>
                <button type="button" className="btn" style={{ background: 'var(--stamp)', color: '#fff' }} onClick={remove}>
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <div className="sheet-actions">
              {!isNew && (
                <button type="button" className="btn danger" onClick={() => setConfirmDelete(true)} aria-label="Delete expense">
                  <TrashIcon size={20} />
                </button>
              )}
              <button type="submit" className="btn gold">
                {isNew ? 'Drop it in' : 'Save'}
              </button>
            </div>
          )}
        </div>
      </motion.form>
    </>
  );
}
