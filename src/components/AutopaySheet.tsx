import { motion } from 'motion/react';
import { useState } from 'react';
import { db, newId, type PayMethod, type Recurring } from '../db';
import type { CategoryId } from '../lib/categories';
import { formatShort, ordinal, todayISO } from '../lib/dates';
import { formatINR, parseINR, toInputString } from '../lib/money';
import { dueBetween, dueLaterThisMonth, ruleStartDate } from '../lib/recurring';
import { useCategories } from '../lib/useCategories';
import { runRecurring } from '../lib/recurringRun';
import CategoryPicker from './CategoryPicker';
import { CardIcon, CashIcon, CloseIcon, PhonePayIcon, TrashIcon } from './icons';
import SubtypePicker from './SubtypePicker';

const METHODS: { id: PayMethod; label: string; icon: React.ReactNode }[] = [
  { id: 'upi', label: 'UPI', icon: <PhonePayIcon size={18} /> },
  { id: 'card', label: 'Card', icon: <CardIcon size={18} /> },
  { id: 'cash', label: 'Cash', icon: <CashIcon size={18} /> },
];

/** Add or edit something that's paid every month on a set day. */
export default function AutopaySheet({ rule, onClose, onDone }: { rule?: Recurring; onClose: () => void; onDone: (message: string, undo?: () => Promise<void>) => void }) {
  const categories = useCategories();
  const today = todayISO();
  const [label, setLabel] = useState(rule?.label ?? '');
  const [amount, setAmount] = useState(rule ? toInputString(rule.amount) : '');
  const [category, setCategory] = useState<CategoryId>(rule?.category ?? 'misc');
  const [subtypeId, setSubtypeId] = useState<string | undefined>(rule?.subtypeId);
  const [method, setMethod] = useState<PayMethod | undefined>(rule?.method);
  const [day, setDay] = useState(rule?.dayOfMonth ?? Number(today.slice(8)));
  const [paidThisMonth, setPaidThisMonth] = useState(false);
  const [hasEnd, setHasEnd] = useState(Boolean(rule?.endDate));
  const [endDate, setEndDate] = useState(rule?.endDate ?? '');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const next = rule ? dueBetween(rule, today, '9999-12-31')[0] : undefined;
  const askPaid = !rule && dueLaterThisMonth(day, today);

  const pickCategory = (id: CategoryId) => {
    if (id !== category) setSubtypeId(undefined);
    setCategory(id);
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const paise = parseINR(amount);
    if (!label.trim()) return setError('Give it a name, like Spotify or Rent.');
    if (!paise || paise <= 0) return setError('Enter the amount.');
    if (hasEnd && !endDate) return setError('Pick when it stops, or turn off "Stops on a date".');
    const fields = { label: label.trim(), amount: paise, category, subtypeId, method, dayOfMonth: day, endDate: hasEnd ? endDate : undefined };
    if (rule) {
      await db.recurring.update(rule.id, fields);
      onDone(`${fields.label} saved. Changes apply from the next payment.`);
    } else {
      const start = ruleStartDate(day, today, askPaid && paidThisMonth);
      await db.recurring.add({ id: newId(), kind: 'out', ...fields, startDate: start, createdAt: Date.now() });
      // If it's due today, pay it now rather than at the next check.
      await runRecurring();
      const dueToday = !paidThisMonth && dueBetween({ dayOfMonth: day, startDate: start, endDate: fields.endDate }, today, today).length > 0;
      onDone(dueToday ? `${fields.label} added and paid for today` : `${fields.label} added. Paid on the ${ordinal(day)} each month.`);
    }
  }

  async function skipNext() {
    if (!rule || !next) return;
    const before = rule.lastRunDate;
    await db.recurring.update(rule.id, { lastRunDate: next });
    onDone(`Skipping ${rule.label} on ${formatShort(next)}`, async () => {
      await db.recurring.update(rule.id, { lastRunDate: before });
    });
  }

  async function togglePause() {
    if (!rule) return;
    await db.recurring.update(rule.id, { paused: !rule.paused });
    onDone(rule.paused ? `${rule.label} resumed` : `${rule.label} paused. Nothing is paid while it's paused.`);
  }

  async function remove() {
    if (!rule) return;
    await db.recurring.delete(rule.id);
    onDone(`${rule.label} removed. Past payments stay in your history.`, async () => {
      await db.recurring.put(rule);
    });
  }

  return (
    <>
      <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.form
        className="sheet"
        role="dialog"
        aria-label={rule ? `Edit ${rule.label}` : 'New autopay'}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        onSubmit={save}
        noValidate
      >
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>{rule ? rule.label : 'New autopay'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="form">
          {rule && (
            <div className="autopay-status">
              {rule.paused ? 'Paused. Nothing is paid until you resume it.' : next ? `Next payment ${formatShort(next)}` : 'No more payments (it has ended).'}
            </div>
          )}

          <label className="field">
            <span>Name</span>
            <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Spotify, rent, gym, phone recharge" autoComplete="off" autoFocus={!rule} />
          </label>

          <label className="amount-big">
            <span>₹</span>
            <input inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount in rupees" />
          </label>

          <label className="field">
            <span>Paid on</span>
            <select className="input" value={day} onChange={(e) => setDay(Number(e.target.value))}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  the {ordinal(d)} of every month{d > 28 ? ' (or the last day)' : ''}
                </option>
              ))}
            </select>
          </label>

          {askPaid && (
            <label className="toggle-row">
              <span>
                <b>Already paid this month</b>
                <small>Then the first one is added next month</small>
              </span>
              <input type="checkbox" className="switch" aria-label="Already paid this month" checked={paidThisMonth} onChange={(e) => setPaidThisMonth(e.target.checked)} />
            </label>
          )}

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

          <label className="toggle-row">
            <span>
              <b>Stops on a date</b>
              <small>For EMIs, a course fee in parts, a trial</small>
            </span>
            <input type="checkbox" className="switch" aria-label="Stops on a date" checked={hasEnd} onChange={(e) => setHasEnd(e.target.checked)} />
          </label>
          {hasEnd && (
            <label className="field">
              <span>Last payment on or before</span>
              <input className="input" type="date" value={endDate} min={today} onChange={(e) => setEndDate(e.target.value)} />
            </label>
          )}

          {error && <div className="error">{error}</div>}

          {rule && !confirmDelete && (
            <div className="autopay-actions">
              {next && !rule.paused && (
                <button type="button" className="chip" onClick={skipNext}>
                  Skip {formatShort(next)}
                </button>
              )}
              <button type="button" className="chip" onClick={togglePause}>
                {rule.paused ? 'Resume' : 'Pause'}
              </button>
            </div>
          )}

          {confirmDelete ? (
            <div className="confirm">
              <p>Remove {rule?.label}? Past payments stay in your history; nothing new is added.</p>
              <div className="row">
                <button type="button" className="btn ghost" onClick={() => setConfirmDelete(false)}>
                  Keep
                </button>
                <button type="button" className="btn" style={{ background: 'var(--stamp)', color: '#fff' }} onClick={remove}>
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="sheet-actions">
              {rule && (
                <button type="button" className="btn danger" onClick={() => setConfirmDelete(true)} aria-label="Remove autopay">
                  <TrashIcon size={20} />
                </button>
              )}
              <button type="submit" className="btn gold">
                {rule ? 'Save' : `Add${parseINR(amount) ? ` · ${formatINR(parseINR(amount)!)} a month` : ''}`}
              </button>
            </div>
          )}
        </div>
      </motion.form>
    </>
  );
}
