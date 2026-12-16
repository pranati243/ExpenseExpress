import { motion } from 'motion/react';
import { useState } from 'react';
import { db, newId, type Iou, type IouDirection, type Trip } from '../db';
import { CATEGORIES, type CategoryId } from '../lib/categories';
import { formatDay, todayISO } from '../lib/dates';
import { addPayment, deleteIou, LedgerError, paidOf, personName, remainingOf, removePayments, saveIou } from '../lib/ledger';
import { formatINR, parseINR, toInputString } from '../lib/money';
import AddBuddy from './AddBuddy';
import { initials } from '../lib/people';
import { lastWalletKey } from '../lib/prefs';
import { CategoryIcon, CloseIcon, TrashIcon, WalletIcon } from './icons';

interface Props {
  trip: Trip;
  iou?: Iou;
  /** Preset for a new IOU. */
  direction?: IouDirection;
  onClose: () => void;
  onSaved?: (message: string) => void;
}

const SHEET_MOTION = {
  initial: { y: '100%' },
  animate: { y: 0 },
  exit: { y: '100%' },
  transition: { type: 'spring' as const, stiffness: 380, damping: 36 },
};

export default function IouSheet({ trip, iou, direction, onClose, onSaved }: Props) {
  const [editing, setEditing] = useState(!iou);

  return (
    <>
      <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div className="sheet" role="dialog" aria-label={iou ? 'IOU' : 'New IOU'} {...SHEET_MOTION}>
        <div className="sheet-grip" />
        {editing ? (
          <IouDetailsForm trip={trip} iou={iou} direction={direction} onClose={iou ? () => setEditing(false) : onClose} onSaved={onSaved} />
        ) : (
          iou && <IouView trip={trip} iou={iou} onClose={onClose} onEdit={() => setEditing(true)} />
        )}
      </motion.div>
    </>
  );
}

function IouView({ trip, iou, onClose, onEdit }: { trip: Trip; iou: Iou; onClose: () => void; onEdit: () => void }) {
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

  async function record() {
    const paise = parseINR(amount);
    if (!paise) return setError('Enter an amount.');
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

  async function remove() {
    await deleteIou(iou);
    onClose();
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
          {iOwe && <Detail k="Files under" v={CATEGORIES.find((c) => c.id === iou.category)?.label ?? 'Misc'} />}
          {iou.sourceExpenseId && <Detail k="From" v="A split bill in your logbook" />}
        </div>

        {iou.payments.length > 0 && (
          <div className="field">
            <span className="field-label">{iOwe ? 'Paid back' : 'Received'}</span>
            <div className="ledger">
              {iou.payments.map((p) => (
                <div className="pay-row" key={p.id}>
                  <span>
                    <b className="num">{formatINR(p.amount)}</b>
                    <small>
                      {formatDay(p.date)} · {p.offset ? 'Cancelled out' : (walletName(p.walletId) ?? 'No wallet')}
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
          </div>
        )}

        {!iou.sourceExpenseId &&
          (confirmDelete ? (
            <div className="confirm">
              <p>Delete this IOU{iou.payments.length ? ' and the repayments recorded on it' : ''}? This can't be undone.</p>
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
              <button type="button" className="btn danger" onClick={() => setConfirmDelete(true)} aria-label="Delete IOU">
                <TrashIcon size={20} />
              </button>
              <button type="button" className="btn ghost" onClick={onEdit}>
                Edit details
              </button>
            </div>
          ))}
        {iou.sourceExpenseId && <div className="hint center">Created by a split. Edit the bill in your logbook to change it.</div>}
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
  onSaved?: (message: string) => void;
}) {
  const [direction, setDirection] = useState<IouDirection>(iou?.direction ?? presetDirection ?? 'iOwe');
  const [personId, setPersonId] = useState<string | undefined>(iou?.personId ?? (trip.people.length === 1 ? trip.people[0].id : undefined));
  const [amount, setAmount] = useState(iou ? toInputString(iou.amount) : '');
  const [reason, setReason] = useState(iou?.reason ?? '');
  const [category, setCategory] = useState<CategoryId>(iou?.category ?? 'food');
  const [date, setDate] = useState(iou?.date ?? todayISO());
  const [error, setError] = useState('');

  async function addBuddy(name: string) {
    const person = { id: newId(), name };
    await db.trips.update(trip.id, { people: [...trip.people, person] });
    setPersonId(person.id);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const paise = parseINR(amount);
    if (!personId) return setError('Pick who it is.');
    if (!paise || paise <= 0) return setError('Enter an amount.');
    const record: Iou = {
      id: iou?.id ?? newId(),
      tripId: trip.id,
      personId,
      direction,
      amount: paise,
      reason: reason.trim(),
      category,
      date,
      payments: iou?.payments ?? [],
      createdAt: iou?.createdAt ?? Date.now(),
    };
    try {
      await saveIou(record);
    } catch (err) {
      return setError(err instanceof LedgerError ? err.message : 'Could not save. Try again.');
    }
    const name = personName(trip, personId);
    onSaved?.(direction === 'iOwe' ? `Noted: you owe ${name} ${formatINR(paise)}` : `Noted: ${name} owes you ${formatINR(paise)}`);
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

        {direction === 'iOwe' && (
          <div className="field">
            <span className="field-label">When you pay it back, file it under</span>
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
        )}

        <label className="field">
          <span>Date</span>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        {error && <div className="error">{error}</div>}
        <button type="submit" className="btn gold block">
          {iou ? 'Save changes' : 'Add IOU'}
        </button>
      </div>
    </form>
  );
}
