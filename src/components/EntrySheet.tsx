import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { useState } from 'react';
import { db, ME, newId, type Expense, type Income, type PayMethod } from '../db';
import { addPersonTo, everydayGroup } from '../lib/group';
import { deleteExpense, LedgerError, personName, restoreDeleted, saveExpense } from '../lib/ledger';
import { buildSplit, draftFromSplit, type SplitDraft } from '../lib/splitDraft';
import SplitEditor from './SplitEditor';
import type { CategoryId } from '../lib/categories';
import { todayISO } from '../lib/dates';
import { INCOME_SOURCES } from '../lib/income';
import { formatINR, parseINR, toInputString } from '../lib/money';
import { useMoney } from '../lib/useMoney';
import { useProfile } from '../lib/useProfile';
import { useToday } from '../lib/useToday';
import BalanceDateNote from './BalanceDateNote';
import CategoryPicker from './CategoryPicker';
import { CardIcon, CashIcon, CategoryIcon, CloseIcon, PhonePayIcon, TrashIcon } from './icons';
import Sheet from './Sheet';
import SubtypePicker from './SubtypePicker';
import { useCategories } from '../lib/useCategories';

export type EntryTarget = { kind: 'out'; expense?: Expense; /** Picked already, for a new spend. */ category?: CategoryId } | { kind: 'in'; income?: Income };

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
  const [amount, setAmount] = useState(existing ? toInputString((target.kind === 'out' && target.expense?.split?.total) || existing.amount) : '');
  const [date, setDate] = useState(existing?.date ?? defaultDate ?? todayISO());
  const [note, setNote] = useState(existing?.note ?? '');
  const ex = target.kind === 'out' ? target.expense : undefined;
  const inc = target.kind === 'in' ? target.income : undefined;
  const [category, setCategory] = useState<CategoryId>(ex?.category ?? (target.kind === 'out' ? target.category : undefined) ?? 'food');
  const [subtypeId, setSubtypeId] = useState<string | undefined>(ex?.subtypeId);
  const [method, setMethod] = useState<PayMethod | undefined>(ex?.method ?? ((localStorage.getItem(LAST_METHOD_KEY) as PayMethod | null) || undefined));
  const profile = useProfile();
  const today = useToday();
  const setupDate = profile && !(existing && existing.createdAt < profile.setupAt) ? profile.setupDate : undefined;
  const [inStartPick, setInStart] = useState(existing ? Boolean(existing.inStart) : true);
  const inStart = Boolean(setupDate && date < setupDate && inStartPick) || undefined;
  const [source, setSource] = useState(inc?.source ?? 'gift');
  const [pocket, setPocket] = useState<'cash' | undefined>(inc?.pocket);
  const money = useMoney();
  const cash = money.ready ? money.cash : null;
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Splitting an everyday bill with friends uses the same maths and IOUs as trips.
  const friends = useLiveQuery(() => db.friends.orderBy('createdAt').toArray(), []);
  const group = everydayGroup(friends ?? []);
  const [splitOn, setSplitOn] = useState(Boolean(ex?.split));
  // Start with just you; tap the friends who were in on it.
  const [draft, setDraft] = useState<SplitDraft>(() => (ex?.split ? draftFromSplit(ex.split) : { payers: [ME], payerAmounts: {}, participants: [ME], mode: 'equal', exact: {}, weights: {}, dishes: [], spreadRest: false }));
  const settledOnThis = useLiveQuery(async () => (ex ? (await db.ious.where('sourceExpenseId').equals(ex.id).toArray()).some((i) => i.payments.length > 0) : false), [ex?.id]);
  const repaymentOf = useLiveQuery(async () => (ex?.iouId ? db.ious.get(ex.iouId) : undefined), [ex?.iouId]);
  const isRepayment = Boolean(ex?.iouId);
  const amountsLocked = Boolean(settledOnThis) || isRepayment;
  const total = parseINR(amount);
  const built = kind === 'out' && splitOn ? buildSplit(total, draft) : null;
  const iPay = !splitOn || draft.payers.includes(ME);

  async function addFriend(name: string) {
    const person = await addPersonTo(group, name);
    setDraft((d) => ({ ...d, participants: [...d.participants, person.id] }));
  }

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
      if (built?.error) return setError(built.error);
      if (isRepayment) {
        // A repayment's amount belongs to its IOU; only the details change here.
        await db.expenses.put({ ...ex!, category, subtypeId, date, inStart, note: note.trim() });
        onSaved('Saved', false);
        return;
      }
      const record: Expense = {
        ...(ex ?? {}),
        id: ex?.id ?? newId(),
        amount: paise,
        category,
        subtypeId,
        method: iPay ? method : undefined,
        date,
        note: note.trim(),
        split: built?.split,
        inStart,
        createdAt,
      };
      if (!record.split) delete record.split;
      try {
        // Works for plain spends too, and tidies away IOUs if a split was turned off.
        await saveExpense(group, record);
      } catch (err) {
        return setError(err instanceof LedgerError ? err.message : 'Could not save. Try again.');
      }
      if (method && iPay) localStorage.setItem(LAST_METHOD_KEY, method);
      const owed = built?.outcome?.owedToMe.reduce((s, x) => s + x.amount, 0) ?? 0;
      onSaved(owed ? `${formatINR(paise)} split · friends owe you ${formatINR(owed)}` : `${formatINR(paise)} · ${categories.get(category).label}`, isNew);
    } else {
      const record: Income = { ...(inc ?? {}), id: inc?.id ?? newId(), amount: paise, date, source, note: note.trim(), inStart, pocket, createdAt };
      await db.incomes.put(record);
      onSaved(`+${formatINR(paise)} added`, isNew);
    }
  }

  async function remove() {
    if (ex) {
      try {
        const snap = await deleteExpense(group, ex);
        onDeleted(`Deleted ${ex.note ? `"${ex.note}"` : 'that spend'}`, () => restoreDeleted(snap));
      } catch (err) {
        setConfirmDelete(false);
        setError(err instanceof LedgerError ? err.message : 'Could not delete. Try again.');
      }
    } else if (inc) {
      await db.incomes.delete(inc.id);
      onDeleted('Deleted that money in', async () => {
        await db.incomes.put(inc);
      });
    }
  }

  return (
    <Sheet label={kind === 'out' ? 'Spend' : 'Money in'} onClose={onClose} onSubmit={save}>
      <div className="sheet-head">
        <h2>{isNew ? (kind === 'out' ? 'Log a spend' : 'Money in') : kind === 'out' ? 'Edit spend' : inc?.transfer ? 'Bank and cash' : 'Edit money in'}</h2>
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
        {isRepayment && repaymentOf && (
          <div className="banner">{ex?.letGo ? 'You let' : 'You paid'} {personName(group, repaymentOf.personId)} {ex?.letGo ? 'off' : 'back'} for "{repaymentOf.reason || 'an IOU'}". To {ex?.letGo ? 'undo that' : 'change the amount'}, untick it in Friends.</div>
        )}
        {settledOnThis && !isRepayment && <div className="banner">A friend has already settled part of this bill, so its amounts are locked. Undo that in Friends to change them.</div>}

        {kind === 'out' && splitOn && <span className="field-label">Total bill</span>}
        <label className={`amount-big ${kind === 'in' ? 'in' : ''}`}>
          <span>{kind === 'in' ? '+₹' : '₹'}</span>
          <input
            inputMode="decimal"
            placeholder="0"
            disabled={kind === 'out' && amountsLocked}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError('');
            }}
            aria-label="Amount in rupees"
            autoFocus={isNew}
          />
        </label>

        {kind === 'out' && !isRepayment && (
          <label className="toggle-row">
            <span>
              <b>Split, or paid for someone</b>
              <small>Friends or family share it, or owe you all of it</small>
            </span>
            <input type="checkbox" className="switch" aria-label="Split with friends" checked={splitOn} disabled={amountsLocked} onChange={(e) => setSplitOn(e.target.checked)} />
          </label>
        )}
        {kind === 'out' && splitOn && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ overflow: 'hidden' }}>
            <SplitEditor trip={group} total={total} draft={draft} onChange={setDraft} onAddBuddy={addFriend} onTotal={setAmount} disabled={amountsLocked} />
          </motion.div>
        )}

        {kind === 'out' ? (
          <>
            <div className="field">
              <span className="field-label">Category</span>
              <CategoryPicker value={category} onChange={pickCategory} />
            </div>
            <SubtypePicker categoryId={category} color={categories.get(category).color} value={subtypeId} onChange={setSubtypeId} />
            {iPay && !isRepayment && (
            <div className="field">
              <span className="field-label">{splitOn ? 'You paid with (optional)' : 'Paid with (optional)'}</span>
              <div className="chips">
                {METHODS.map((m) => (
                  <button type="button" key={m.id} className="chip" aria-pressed={method === m.id} onClick={() => setMethod(method === m.id ? undefined : m.id)}>
                    {m.icon}
                    {m.label}
                  </button>
                ))}
              </div>
              {cash !== null && method === 'cash' && <div className="hint">Comes out of your cash: {formatINR(cash)} right now.</div>}
            </div>
            )}
          </>
        ) : inc?.transfer ? (
          <div className="hint">{inc.transfer === 'toCash' ? 'Moved from your bank to cash.' : 'Moved from cash to your bank.'} Your total stays the same.</div>
        ) : (
          <>
          {cash !== null && (
            <div className="field">
              <span className="field-label">Goes into</span>
              <div className="chips">
                <button type="button" className="chip" aria-pressed={!pocket} onClick={() => setPocket(undefined)}>
                  <CardIcon size={18} />
                  Bank
                </button>
                <button type="button" className="chip" aria-pressed={pocket === 'cash'} onClick={() => setPocket('cash')}>
                  <CashIcon size={18} />
                  Cash
                </button>
              </div>
            </div>
          )}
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
          </>
        )}

        <label className="field">
          <span>Date</span>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <BalanceDateNote date={date} today={today} setupDate={setupDate} inStart={inStartPick} onInStart={setInStart} />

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
              <button type="button" className="btn" style={{ background: 'var(--stamp-fill)', color: '#fff' }} onClick={remove}>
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
    </Sheet>
  );
}
