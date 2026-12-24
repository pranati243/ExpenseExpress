import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { useState } from 'react';
import { addPersonTo } from '../lib/group';
import { db, newId, type Iou, type IouDirection, type Trip } from '../db';
import type { CategoryId } from '../lib/categories';
import { useCategories } from '../lib/useCategories';
import CategoryPicker from './CategoryPicker';
import { formatDay, todayISO } from '../lib/dates';
import { addPayment, deleteExpense, deleteIou, LedgerError, letGoOf, paidOf, personName, remainingOf, removePayments, restoreDeleted, saveIou, savePaidFor } from '../lib/ledger';
import { formatINR, parseINR, toInputString } from '../lib/money';
import AddBuddy from './AddBuddy';
import { initials } from '../lib/people';
import { lastWalletKey } from '../lib/prefs';
import { CategoryIcon, CloseIcon, TrashIcon, WalletIcon } from './icons';
import Sheet from './Sheet';

interface Props {
  trip: Trip;
  iou?: Iou;
  /** Preset for a new IOU. */
  direction?: IouDirection;
  onClose: () => void;
  onSaved?: (message: string, undo?: () => Promise<void>) => void;
}

export default function IouSheet({ trip, iou, direction, onClose, onSaved }: Props) {
  const [editing, setEditing] = useState(!iou);

  return (
    <Sheet label={iou ? 'IOU' : 'New IOU'} onClose={onClose}>
      {editing ? (
        <IouDetailsForm trip={trip} iou={iou} direction={direction} onClose={iou ? () => setEditing(false) : onClose} onSaved={onSaved} />
      ) : (
        iou && <IouView trip={trip} iou={iou} onClose={onClose} onEdit={() => setEditing(true)} onSaved={onSaved} />
      )}
    </Sheet>
  );
}

function IouView({ trip, iou, onClose, onEdit, onSaved }: { trip: Trip; iou: Iou; onClose: () => void; onEdit: () => void; onSaved: Props['onSaved'] }) {
  const categories = useCategories();
  const name = personName(trip, iou.personId);
  const left = remainingOf(iou);
  const paid = paidOf(iou);
  const iOwe = iou.direction === 'iOwe';
  const remembered = localStorage.getItem(lastWalletKey(trip.id));

  const [amount, setAmount] = useState(toInputString(left));
  const [walletId, setWalletId] = useState<string | undefined>(trip.wallets.find((w) => w.id === remembered)?.id ?? trip.wallets[0]?.id);
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [deleteError, setDeleteError] = useState('');
  // The bill this came from, if any: deleting the IOU means deleting that.
  const bill = useLiveQuery(async () => (iou.sourceExpenseId ? db.expenses.get(iou.sourceExpenseId) : undefined), [iou.sourceExpenseId]);
  const paidForThem = Boolean(bill?.split && bill.split.shares.length === 1 && bill.split.shares[0].who === iou.personId);

  async function record() {
    const paise = parseINR(amount);
    if (!paise) return setError('Enter an amount.');
    if (!date) return setError('Pick a date.');
    try {
      await addPayment(trip, iou, { amount: paise, walletId, date });
      if (walletId) localStorage.setItem(lastWalletKey(trip.id), walletId);
      setError('');
      const nextLeft = left - paise;
      setAmount(toInputString(Math.max(0, nextLeft)));
      if (nextLeft <= 0) onClose();
    } catch (err) {
      setError(err instanceof LedgerError ? err.message : 'Could not record that. Try again.');
    }
  }

  async function letGo() {
    try {
      const ids = await letGoOf(trip, iou);
      onSaved?.(iOwe ? `${name} let go of ${formatINR(left)}` : `Let go of ${formatINR(left)} from ${name}`, () => removePayments(iou.id, ids));
      onClose();
    } catch (err) {
      setError(err instanceof LedgerError ? err.message : 'Could not do that. Try again.');
    }
  }

  async function remove() {
    try {
      if (iou.sourceExpenseId && bill) {
        const snap = await deleteExpense(trip, bill);
        onSaved?.('Bill and its IOUs deleted', () => restoreDeleted(snap));
      } else {
        const undo = await deleteIou(iou);
        onSaved?.('IOU deleted', undo);
      }
      onClose();
    } catch (err) {
      setConfirmDelete(false);
      setDeleteError(err instanceof LedgerError ? err.message : 'Could not delete. Try again.');
    }
  }

  const walletName = (id?: string) => trip.wallets.find((w) => w.id === id)?.name;

  return (
    <>
      <div className="sheet-head">
        <h2>{iOwe ? `You owe ${name}` : `${name} owes you`}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <CloseIcon size={20} />
        </button>
      </div>

      <div className={`iou-summary ${iOwe ? 'out' : 'in'}`}>
        <span className="avatar big">{initials(name)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="iou-left num">{left === 0 ? 'Settled' : formatINR(left)}</div>
          <div className="hint">
            {left === 0 ? `${formatINR(iou.amount)} in full` : paid > 0 ? `left of ${formatINR(iou.amount)}` : iou.reason || 'Not paid yet'}
          </div>
          <div className="meter">
            <motion.div initial={{ width: 0 }} animate={{ width: `${(paid / iou.amount) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="form" style={{ marginTop: 14 }}>
        <div className="detail-list">
          {iou.reason && <Detail k="For" v={iou.reason} />}
          <Detail k="Date" v={formatDay(iou.date)} />
          {iOwe && <Detail k="Files under" v={categories.get(iou.category).label} />}
          {iou.sourceExpenseId && <Detail k="From" v={paidForThem ? 'You paid for them' : 'A split bill'} />}
        </div>

        {iou.payments.length > 0 && (
          <div className="field">
            <span className="field-label">{iou.payments.every((p) => p.letGo) ? 'Closed' : iOwe ? 'Paid back' : 'Received'}</span>
            <div className="ledger">
              {iou.payments.map((p) => (
                <div className="pay-row" key={p.id}>
                  <span>
                    <b className="num">{formatINR(p.amount)}</b>
                    <small>
                      {formatDay(p.date)} · {p.letGo ? 'Let go' : p.offset ? 'Cancelled out' : (walletName(p.walletId) ?? 'No wallet')}
                    </small>
                  </span>
                  <button type="button" className="link-btn danger-link" onClick={() => removePayments(iou.id, [p.id])}>
                    Undo
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {left > 0 && (
          <div className="field pay-box">
            <span className="field-label">{iOwe ? 'Record a payment to ' + name : 'Record money from ' + name}</span>
            <div className="row-2">
              <div className="money-input">
                <input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Payment amount" />
              </div>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Payment date" />
            </div>
            {trip.wallets.length > 0 && (
              <div className="chips">
                {trip.wallets.map((w) => (
                  <button type="button" key={w.id} className="chip" aria-pressed={walletId === w.id} onClick={() => setWalletId(w.id)}>
                    <WalletIcon kind={w.kind} size={18} />
                    {w.name}
                  </button>
                ))}
              </div>
            )}
            {iOwe && <div className="hint">This gets added to your spending as soon as you record it.</div>}
            {error && <div className="error">{error}</div>}
            <button type="button" className="btn gold block" onClick={record}>
              {parseINR(amount) === left ? (iOwe ? 'Paid in full' : 'Received in full') : 'Record part payment'}
            </button>
            <button type="button" className="btn love block" onClick={letGo}>
              <CategoryIcon icon="heart" size={22} />
              {iOwe ? 'They let it go' : 'Let it go'}
            </button>
            <div className="hint center">
              {iOwe
                ? 'Closes this without paying. Nothing is added to your spending.'
                : iou.sourceExpenseId
                  ? `No money comes in. The ${formatINR(left)} you paid counts as your own spending.`
                  : 'Closes this without any money coming in.'}
            </div>
          </div>
        )}

        {deleteError && <div className="error">{deleteError}</div>}
        {confirmDelete ? (
          <div className="confirm">
            <p>
              {!iou.sourceExpenseId
                ? `Delete this IOU${iou.payments.length ? ' and the repayments recorded on it' : ''}?`
                : paidForThem
                  ? `Delete this, and the ${formatINR(iou.amount)} you paid? Your balance goes back to what it was.`
                  : `This came from a split bill. Delete the whole bill${bill?.split ? ` of ${formatINR(bill.split.total)}` : ''} and every IOU on it?`}
            </p>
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
            <button type="button" className="btn danger" style={{ flex: 1, width: 'auto' }} onClick={() => setConfirmDelete(true)}>
              <TrashIcon size={20} /> Delete
            </button>
            {!iou.sourceExpenseId && (
              <button type="button" className="btn ghost" onClick={onEdit}>
                Edit details
              </button>
            )}
          </div>
        )}
        {iou.sourceExpenseId && <div className="hint center">To change the amount or who's in it, open the bill in {trip.id ? 'the logbook' : 'Recent on Home, or in the Calendar'}.</div>}
      </div>
    </>
  );
}

function Detail({ k, v }: { k: string; v: string }) {
  return (
    <div className="detail">
      <span>{k}</span>
      <b>{v}</b>
    </div>
  );
}

function IouDetailsForm({
  trip,
  iou,
  direction: presetDirection,
  onClose,
  onSaved,
}: {
  trip: Trip;
  iou?: Iou;
  direction?: IouDirection;
  onClose: () => void;
  onSaved?: (message: string, undo?: () => Promise<void>) => void;
}) {
  const [direction, setDirection] = useState<IouDirection>(iou?.direction ?? presetDirection ?? 'iOwe');
  const [personId, setPersonId] = useState<string | undefined>(iou?.personId ?? (trip.people.length === 1 ? trip.people[0].id : undefined));
  const [amount, setAmount] = useState(iou ? toInputString(iou.amount) : '');
  const [reason, setReason] = useState(iou?.reason ?? '');
  const [category, setCategory] = useState<CategoryId>(iou?.category ?? 'food');
  const [date, setDate] = useState(iou?.date ?? todayISO());
  const [error, setError] = useState('');
  // New ones usually mean you've just paid; one you noted earlier is only changed if you say so.
  const [paidNow, setPaidNow] = useState(!iou);
  const remembered = localStorage.getItem(lastWalletKey(trip.id));
  const [walletId, setWalletId] = useState<string | undefined>(trip.wallets.find((w) => w.id === remembered)?.id ?? trip.wallets[0]?.id);
  const [busy, setBusy] = useState(false);
  const paidFor = direction === 'owesMe' && paidNow;

  async function addBuddy(name: string) {
    const person = await addPersonTo(trip, name);
    setPersonId(person.id);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const paise = parseINR(amount);
    if (!personId) return setError('Pick who it is.');
    if (!paise || paise <= 0) return setError('Enter an amount.');
    if (!date) return setError('Pick a date.');
    const record: Iou = {
      id: iou?.id ?? newId(),
      tripId: trip.id || undefined,
      personId,
      direction,
      amount: paise,
      reason: reason.trim(),
      category,
      date,
      payments: iou?.payments ?? [],
      createdAt: iou?.createdAt ?? Date.now(),
    };
    if (busy) return;
    setBusy(true);
    try {
      if (paidFor) await savePaidFor(trip, record, walletId);
      else await saveIou(record);
    } catch (err) {
      setBusy(false);
      return setError(err instanceof LedgerError ? err.message : 'Could not save. Try again.');
    }
    const name = personName(trip, personId);
    onSaved?.(direction === 'iOwe' ? `Noted: you owe ${name} ${formatINR(paise)}` : paidFor ? `Paid ${formatINR(paise)} for ${name}. They owe you all of it` : `Noted: ${name} owes you ${formatINR(paise)}`);
    onClose();
  }

  return (
    <form onSubmit={save} noValidate>
      <div className="sheet-head">
        <h2>{iou ? 'Edit IOU' : 'New IOU'}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <CloseIcon size={20} />
        </button>
      </div>
      <div className="form">
        <div className="tabs" role="tablist">
          {(['iOwe', 'owesMe'] as const).map((d) => (
            <button type="button" key={d} role="tab" className="tab" aria-selected={direction === d} disabled={Boolean(iou?.payments.length)} onClick={() => setDirection(d)}>
              {direction === d && <motion.span layoutId="dir-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              {d === 'iOwe' ? 'I owe them' : 'They owe me'}
            </button>
          ))}
        </div>

        <div className="field">
          <span className="field-label">Who</span>
          {trip.people.length > 0 && (
            <div className="chips">
              {trip.people.map((p) => (
                <button type="button" key={p.id} className="chip who" aria-pressed={personId === p.id} onClick={() => setPersonId(p.id)}>
                  <span className="avatar">{initials(p.name)}</span>
                  {p.name}
                </button>
              ))}
            </div>
          )}
          <AddBuddy compact existing={trip.people} onAdd={addBuddy} />
        </div>

        <label className="amount-big">
          <span>₹</span>
          <input inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount in rupees" />
        </label>

        <label className="field">
          <span>For</span>
          <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Scooter rental" autoComplete="off" />
        </label>

        {direction === 'owesMe' && (
          <label className="toggle-row">
            <span>
              <b>I paid for this</b>
              <small>{paidNow ? 'Takes it out of your balance now. It comes back when they pay you, and never counts as your spending.' : "Only notes it. Use this if the money is already out of your balance."}</small>
            </span>
            <input type="checkbox" className="switch" aria-label="I paid for this" checked={paidNow} onChange={(e) => setPaidNow(e.target.checked)} />
          </label>
        )}
        {paidFor && trip.wallets.length > 0 && (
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

        {(direction === 'iOwe' || paidFor) && (
          <div className="field">
            <span className="field-label">{paidFor ? 'What it was' : 'When you pay it back, file it under'}</span>
            <CategoryPicker value={category} onChange={setCategory} />
          </div>
        )}

        <label className="field">
          <span>Date</span>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        {error && <div className="error">{error}</div>}
        <button type="submit" className="btn gold block" disabled={busy}>
          {iou ? 'Save changes' : 'Add IOU'}
        </button>
      </div>
    </form>
  );
}
