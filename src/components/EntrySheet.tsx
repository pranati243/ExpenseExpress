import { motion } from 'motion/react';
import { useState } from 'react';
import { db, newId, type Expense, type Income, type PayMethod } from '../db';
import type { CategoryId } from '../lib/categories';
import { todayISO } from '../lib/dates';
import { INCOME_SOURCES } from '../lib/income';
import { formatINR, parseINR, toInputString } from '../lib/money';
import CategoryPicker from './CategoryPicker';
import { CardIcon, CashIcon, CategoryIcon, CloseIcon, PhonePayIcon, TrashIcon } from './icons';
import SubtypePicker from './SubtypePicker';
import { useCategories } from '../lib/useCategories';

export type EntryTarget = { kind: 'out'; expense?: Expense } | { kind: 'in'; income?: Income };

const METHODS: { id: PayMethod; label: string; icon: React.ReactNode }[] = [
  { id: 'upi', label: 'UPI', icon: <PhonePayIcon size={18} /> },
  { id: 'cash', label: 'Cash', icon: <CashIcon size={18} /> },
  { id: 'card', label: 'Card', icon: <CardIcon size={18} /> },
];

const LAST_METHOD_KEY = 'ee:lastMethod';

/** Log an everyday spend or money that came in. Trip spends use the trip's own sheet. */
export default function EntrySheet({
  target,
  defaultDate,
  onClose,
  onSaved,
  onDeleted,
}: {
  target: EntryTarget;
  /** Date for a new entry, e.g. the day picked in the calendar. */
  defaultDate?: string;
  onClose: () => void;
  onSaved: (message: string, isNew: boolean) => void;
  onDeleted: (message: string, undo: () => Promise<void>) => void;
}) {
  const existing = target.kind === 'out' ? target.expense : target.income;
  const isNew = !existing;
  const categories = useCategories();

  const [kind, setKind] = useState<'out' | 'in'>(target.kind);
  const [amount, setAmount] = useState(existing ? toInputString(existing.amount) : '');
  const [date, setDate] = useState(existing?.date ?? defaultDate ?? todayISO());
  const [note, setNote] = useState(existing?.note ?? '');
  const ex = target.kind === 'out' ? target.expense : undefined;
  const inc = target.kind === 'in' ? target.income : undefined;
  const [category, setCategory] = useState<CategoryId>(ex?.category ?? 'food');
  const [subtypeId, setSubtypeId] = useState<string | undefined>(ex?.subtypeId);
  const [method, setMethod] = useState<PayMethod | undefined>(ex?.method ?? ((localStorage.getItem(LAST_METHOD_KEY) as PayMethod | null) || undefined));
  const [source, setSource] = useState(inc?.source ?? 'gift');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const pickCategory = (id: CategoryId) => {
    if (id !== category) setSubtypeId(undefined);
    setCategory(id);
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const paise = parseINR(amount);
    if (!paise || paise <= 0) return setError('Enter an amount.');
    if (!date) return setError('Pick a date.');
    const createdAt = existing?.createdAt ?? Date.now();
    if (kind === 'out') {
      const record: Expense = {
        ...(ex ?? {}),
        id: ex?.id ?? newId(),
        amount: paise,
        category,
        subtypeId,
        method,
        date,
        note: note.trim(),
        createdAt,
      };
      await db.expenses.put(record);
      if (method) localStorage.setItem(LAST_METHOD_KEY, method);
      onSaved(`${formatINR(paise)} · ${categories.get(category).label}`, isNew);
    } else {
      const record: Income = { ...(inc ?? {}), id: inc?.id ?? newId(), amount: paise, date, source, note: note.trim(), createdAt };
      await db.incomes.put(record);
      onSaved(`+${formatINR(paise)} added`, isNew);
    }
  }

  async function remove() {
    if (ex) {
      await db.expenses.delete(ex.id);
      onDeleted(`Deleted ${ex.note ? `"${ex.note}"` : 'that spend'}`, async () => {
        await db.expenses.put(ex);
      });
    } else if (inc) {
      await db.incomes.delete(inc.id);
      onDeleted('Deleted that money in', async () => {
        await db.incomes.put(inc);
      });
    }
  }

  return (
    <>
      <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.form
        className="sheet"
        role="dialog"
        aria-label={kind === 'out' ? 'Spend' : 'Money in'}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        onSubmit={save}
        noValidate
      >
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>{isNew ? (kind === 'out' ? 'Log a spend' : 'Money in') : kind === 'out' ? 'Edit spend' : 'Edit money in'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="form">
          {isNew && (
            <div className="tabs" role="tablist">
              {(['out', 'in'] as const).map((k) => (
                <button key={k} type="button" role="tab" className="tab" aria-selected={kind === k} onClick={() => setKind(k)}>
                  {kind === k && <motion.span layoutId="entry-kind-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                  {k === 'out' ? 'Spend' : 'Money in'}
                </button>
              ))}
            </div>
          )}

          {(ex?.recurringId || inc?.recurringId) && <div className="banner">Added automatically. Editing it here changes just this one.</div>}

          <label className={`amount-big ${kind === 'in' ? 'in' : ''}`}>
            <span>{kind === 'in' ? '+₹' : '₹'}</span>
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

          {kind === 'out' ? (
            <>
              <div className="field">
                <span className="field-label">Category</span>
                <CategoryPicker value={category} onChange={pickCategory} />
              </div>
              <SubtypePicker categoryId={category} color={categories.get(category).color} value={subtypeId} onChange={setSubtypeId} />
              <div className="field">
                <span className="field-label">Paid with (optional)</span>
                <div className="chips">
                  {METHODS.map((m) => (
                    <button type="button" key={m.id} className="chip" aria-pressed={method === m.id} onClick={() => setMethod(method === m.id ? undefined : m.id)}>
                      {m.icon}
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="field">
              <span className="field-label">Where it came from</span>
              <div className="chips">
                {INCOME_SOURCES.map((s) => (
                  <button type="button" key={s.id} className="chip" aria-pressed={source === s.id} onClick={() => setSource(s.id)}>
                    <CategoryIcon icon={s.icon} size={18} />
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="field">
            <span>Date</span>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <label className="field">
            <span>Note</span>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === 'out' ? 'Chai and samosa' : 'Birthday money from Nani'} autoComplete="off" />
          </label>

          {error && <div className="error">{error}</div>}

          {confirmDelete ? (
            <div className="confirm">
              <p>Delete this? You can undo it straight after.</p>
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
                <button type="button" className="btn danger" onClick={() => setConfirmDelete(true)} aria-label="Delete">
                  <TrashIcon size={20} />
                </button>
              )}
              <button type="submit" className="btn gold">
                {isNew ? (kind === 'out' ? 'Drop it in' : 'Add money') : 'Save'}
              </button>
            </div>
          )}
        </div>
      </motion.form>
    </>
  );
}
