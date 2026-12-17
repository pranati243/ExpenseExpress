import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { useState } from 'react';
import { db, ME, newId, type Expense, type Phase, type Trip } from '../db';
import { PHASE_LABEL, phaseForDate } from '../lib/calc';
import type { CategoryId } from '../lib/categories';
import CategoryPicker from './CategoryPicker';
import SubtypePicker from './SubtypePicker';
import { useCategories } from '../lib/useCategories';
import { todayISO } from '../lib/dates';
import { deleteExpense, LedgerError, personName, saveExpense, type DeleteSnapshot } from '../lib/ledger';
import { parseINR, toInputString } from '../lib/money';
import { CloseIcon, TrashIcon, WalletIcon } from './icons';
import SplitEditor from './SplitEditor';
import { buildSplit, draftFromSplit, newDraft, type SplitDraft } from '../lib/splitDraft';
import { lastWalletKey } from '../lib/prefs';

interface Props {
  trip: Trip;
  expense?: Expense;
  onClose: () => void;
  onSaved: (isNew: boolean) => void;
  onDeleted?: (snap: DeleteSnapshot) => void;
}

const PHASES: Phase[] = ['pre', 'during', 'post'];

export default function ExpenseSheet({ trip, expense, onClose, onSaved, onDeleted }: Props) {
  const isNew = !expense;
  const rememberedWallet = localStorage.getItem(lastWalletKey(trip.id));
  const defaultWallet = trip.wallets.find((w) => w.id === rememberedWallet)?.id ?? trip.wallets[0]?.id;

  const [amount, setAmount] = useState(expense ? toInputString(expense.split?.total ?? expense.amount) : '');
  const [category, setCategory] = useState<CategoryId>(expense?.category ?? 'food');
  const [subtypeId, setSubtypeId] = useState<string | undefined>(expense?.subtypeId);
  const categories = useCategories();
  // A type belongs to one category, so switching category clears it.
  const pickCategory = (id: CategoryId) => {
    if (id !== category) setSubtypeId(undefined);
    setCategory(id);
  };
  const [date, setDate] = useState(expense?.date ?? todayISO());
  const [walletId, setWalletId] = useState<string | undefined>(expense?.walletId ?? defaultWallet);
  const [note, setNote] = useState(expense?.note ?? '');
  const [override, setOverride] = useState<Phase | undefined>(expense?.phaseOverride);
  const [splitOn, setSplitOn] = useState(Boolean(expense?.split));
  const [draft, setDraft] = useState<SplitDraft>(() => (expense?.split ? draftFromSplit(expense.split) : newDraft(trip)));
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Once someone has paid you back (or you them) on this bill, its amounts are frozen.
  const settledOnThis = useLiveQuery(
    async () => (expense ? (await db.ious.where('sourceExpenseId').equals(expense.id).toArray()).some((i) => i.payments.length > 0) : false),
    [expense?.id],
  );
  const repaymentOf = useLiveQuery(async () => (expense?.iouId ? db.ious.get(expense.iouId) : undefined), [expense?.iouId]);
  const isRepayment = Boolean(expense?.iouId);
  const amountsLocked = Boolean(settledOnThis) || isRepayment;

  const autoPhase = phaseForDate(trip, date);
  const phase = override ?? autoPhase;
  const total = parseINR(amount);
  const built = splitOn ? buildSplit(total, draft) : null;
  const iPaySomething = !splitOn || draft.payers.includes(ME);

  function pickPhase(p: Phase) {
    setOverride(p === autoPhase ? undefined : p);
  }

  async function addBuddy(name: string) {
    const person = { id: newId(), name };
    await db.trips.update(trip.id, { people: [...trip.people, person] });
    setDraft((d) => ({ ...d, participants: [...d.participants, person.id] }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!total || total <= 0) return setError('Enter how much it was.');
    if (!date) return setError('Pick a date.');
    if (built?.error) return setError(built.error);

    const record: Expense = {
      id: expense?.id ?? newId(),
      tripId: trip.id,
      amount: total,
      category,
      subtypeId,
      date,
      phaseOverride: override === autoPhase ? undefined : override,
      note: note.trim(),
      walletId: iPaySomething ? walletId : undefined,
      split: built?.split,
      iouId: expense?.iouId,
      paid: expense?.iouId ? expense.paid : undefined,
      createdAt: expense?.createdAt ?? Date.now(),
    };
    try {
      if (isRepayment) await db.expenses.put({ ...expense!, category, subtypeId, date, note: record.note, phaseOverride: record.phaseOverride });
      else await saveExpense(trip, record);
    } catch (err) {
      return setError(err instanceof LedgerError ? err.message : 'Could not save. Try again.');
    }
    if (walletId && iPaySomething) localStorage.setItem(lastWalletKey(trip.id), walletId);
    onSaved(isNew);
  }

  async function remove() {
    if (!expense) return;
    try {
      const snap = await deleteExpense(trip, expense);
      onClose();
      onDeleted?.(snap);
    } catch (err) {
      setConfirmDelete(false);
      setError(err instanceof LedgerError ? err.message : 'Could not delete. Try again.');
    }
  }

  return (
    <>
      <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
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
          <h2>{isNew ? 'Log a spend' : isRepayment ? 'Repayment' : 'Edit spend'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="form">
          {isRepayment && repaymentOf && (
            <div className="banner">
              You paid {personName(trip, repaymentOf.personId)} back for "{repaymentOf.reason || 'an IOU'}". To change the amount, untick it in the Ledger.
            </div>
          )}
          {settledOnThis && !isRepayment && (
            <div className="banner">Someone has already settled part of this bill, so its amounts are locked. Undo that in the Ledger to change them.</div>
          )}

          <div className="field">
            {splitOn && <span className="field-label">Total bill</span>}
            <label className="amount-big">
              <span>₹</span>
              <input
                inputMode="decimal"
                placeholder="0"
                value={amount}
                disabled={amountsLocked}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError('');
                }}
                aria-label={splitOn ? 'Total bill in rupees' : 'Amount in rupees'}
                autoFocus={isNew}
              />
            </label>
          </div>

          {!isRepayment && (
            <label className="toggle-row">
              <span>
                <b>Split with buddies</b>
                <small>Shared bill, someone else paid, or several people paid</small>
              </span>
              <input type="checkbox" className="switch" aria-label="Split with buddies" checked={splitOn} disabled={amountsLocked} onChange={(e) => setSplitOn(e.target.checked)} />
            </label>
          )}

          {splitOn && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ overflow: 'hidden' }}>
              <SplitEditor trip={trip} total={total} draft={draft} onChange={setDraft} onAddBuddy={addBuddy} disabled={amountsLocked} />
            </motion.div>
          )}

          <div className="field">
            <span className="field-label">Category</span>
            <CategoryPicker value={category} onChange={pickCategory} />
          </div>

          <SubtypePicker categoryId={category} color={categories.get(category).color} value={subtypeId} onChange={setSubtypeId} mode={trip.mode} />

          {trip.wallets.length > 0 && iPaySomething && !isRepayment && (
            <div className="field">
              <span className="field-label">{splitOn ? 'You paid from' : 'Paid from'}</span>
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
              <p>
                {isRepayment
                  ? 'Delete this repayment? The IOU goes back to unpaid.'
                  : splitOn
                    ? 'Delete this bill and the IOUs it created? You can undo it straight after.'
                    : 'Delete this expense? You can undo it straight after.'}
              </p>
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
