import { motion } from 'motion/react';
import { useState } from 'react';
import { db, newId, type Jar, type JarKind, type JarMove } from '../db';
import { ICON_CHOICES, type CategoryId, type IconName } from '../lib/categories';
import { formatShort, todayISO } from '../lib/dates';
import { ICON_LABEL } from '../lib/iconLabels';
import { addToJar, buyFromJar, deleteJar, undoBuy } from '../lib/jarStore';
import { monthsLabel, perMonthToReach, stillNeeded } from '../lib/jars';
import { formatINR, parseINR, toInputString } from '../lib/money';
import CategoryPicker from './CategoryPicker';
import { CategoryIcon, CloseIcon, TrashIcon } from './icons';

type Mode = 'view' | 'edit' | 'buy';

interface Props {
  jar?: Jar;
  /** Preset for a new jar. */
  kind?: JarKind;
  balance: number;
  moves: JarMove[];
  free: number;
  onClose: () => void;
  onDone: (message: string, extra?: { celebrate?: boolean; undo?: () => Promise<void> }) => void;
}

export default function JarSheet({ jar, kind, balance, moves, free, onClose, onDone }: Props) {
  const [mode, setMode] = useState<Mode>(jar ? 'view' : 'edit');
  return (
    <>
      <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        className="sheet"
        role="dialog"
        aria-label={jar ? jar.name : 'New goal'}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
      >
        <div className="sheet-grip" />
        {mode === 'edit' && <JarForm jar={jar} kind={kind} onClose={jar ? () => setMode('view') : onClose} onDone={onDone} />}
        {mode === 'view' && jar && <JarView jar={jar} balance={balance} moves={moves} free={free} onClose={onClose} onEdit={() => setMode('edit')} onBuy={() => setMode('buy')} onDone={onDone} />}
        {mode === 'buy' && jar && <BuyForm jar={jar} balance={balance} free={free} onBack={() => setMode('view')} onDone={onDone} />}
      </motion.div>
    </>
  );
}

function JarForm({ jar, kind: presetKind, onClose, onDone }: { jar?: Jar; kind?: JarKind; onClose: () => void; onDone: Props['onDone'] }) {
  const [kind, setKind] = useState<JarKind>(jar?.kind ?? presetKind ?? 'wish');
  const [name, setName] = useState(jar?.name ?? '');
  const [target, setTarget] = useState(jar?.target ? toInputString(jar.target) : '');
  const [hasDate, setHasDate] = useState(Boolean(jar?.targetDate));
  const [targetDate, setTargetDate] = useState(jar?.targetDate ?? '');
  const [icon, setIcon] = useState<IconName>(jar?.icon ?? 'gift');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function save() {
    const t = target.trim() ? parseINR(target) : undefined;
    if (!name.trim()) return setError(kind === 'wish' ? 'What do you want to buy?' : 'What are you saving for?');
    if (t === null) return setError('The amount should be a number, like 1000.');
    if (kind === 'wish' && !t) return setError('Enter its price.');
    if (hasDate && !targetDate) return setError('Pick a date, or turn off "By a date".');
    const fields = { kind, name: name.trim(), target: t || undefined, targetDate: kind === 'piggy' && hasDate ? targetDate : undefined, icon };
    if (jar) {
      await db.jars.update(jar.id, fields);
      onDone('Saved');
    } else {
      await db.jars.add({ id: newId(), ...fields, createdAt: Date.now() });
      onDone(kind === 'wish' ? `${fields.name} added to your wishlist` : `${fields.name} piggy bank started`);
    }
  }

  return (
    <>
      <div className="sheet-head">
        <h2>{jar ? 'Edit' : kind === 'wish' ? 'New wish' : 'New piggy bank'}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <CloseIcon size={20} />
        </button>
      </div>
      <div className="form">
        {!jar && (
          <div className="tabs" role="tablist">
            {(['wish', 'piggy'] as const).map((k) => (
              <button key={k} type="button" role="tab" className="tab" aria-selected={kind === k} onClick={() => setKind(k)}>
                {kind === k && <motion.span layoutId="jar-kind-pill" className="tab-pill" />}
                {k === 'wish' ? 'Wishlist item' : 'Piggy bank'}
              </button>
            ))}
          </div>
        )}
        <p className="hint" style={{ margin: 0 }}>
          {kind === 'wish' ? 'Something to buy, like sunglasses. Fill it up, then tap Buy it.' : 'A long-term pot, like higher studies or a laptop. It can have a goal and a date, or neither.'}
        </p>
        <label className="field">
          <span>Name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === 'wish' ? 'Sunglasses' : 'Higher studies'} autoComplete="off" maxLength={40} />
        </label>
        <label className="field">
          <span>{kind === 'wish' ? 'Price' : 'Goal (optional)'}</span>
          <span className="money-input">
            <input className="input" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={kind === 'wish' ? '1000' : '200000'} />
          </span>
        </label>
        {kind === 'piggy' && (
          <>
            <label className="toggle-row">
              <span>
                <b>By a date</b>
                <small>See how much to put in each month</small>
              </span>
              <input type="checkbox" className="switch" aria-label="By a date" checked={hasDate} onChange={(e) => setHasDate(e.target.checked)} />
            </label>
            {hasDate && <input className="input" type="date" value={targetDate} min={todayISO()} onChange={(e) => setTargetDate(e.target.value)} aria-label="Target date" />}
          </>
        )}
        <div className="field">
          <span className="field-label">Icon</span>
          <div className="icon-picks" role="radiogroup" aria-label="Icon">
            {ICON_CHOICES.map((n) => (
              <button type="button" key={n} role="radio" aria-checked={icon === n} aria-label={ICON_LABEL[n]} className="icon-pick" onClick={() => setIcon(n)}>
                <CategoryIcon icon={n} size={20} />
              </button>
            ))}
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        {confirmDelete ? (
          <div className="confirm">
            <p>Delete {jar?.name}? Its money goes back to being free to spend.</p>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setConfirmDelete(false)}>
                Keep
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: 'var(--stamp)', color: '#fff' }}
                onClick={async () => {
                  await deleteJar(jar!.id);
                  onDone(`${jar!.name} deleted`);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="sheet-actions">
            {jar && (
              <button type="button" className="btn danger" onClick={() => setConfirmDelete(true)} aria-label="Delete">
                <TrashIcon size={20} />
              </button>
            )}
            <button type="button" className="btn gold" onClick={save}>
              {jar ? 'Save' : kind === 'wish' ? 'Add to wishlist' : 'Start saving'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function JarView({
  jar,
  balance,
  moves,
  free,
  onClose,
  onEdit,
  onBuy,
  onDone,
}: {
  jar: Jar;
  balance: number;
  moves: JarMove[];
  free: number;
  onClose: () => void;
  onEdit: () => void;
  onBuy: () => void;
  onDone: Props['onDone'];
}) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const need = stillNeeded(jar, balance);
  const pace = perMonthToReach(jar, balance, todayISO());
  const pct = jar.target ? Math.min(100, (balance / jar.target) * 100) : null;
  const full = jar.kind === 'wish' && need === 0;

  async function move(sign: 1 | -1) {
    const v = parseINR(amount);
    if (!v || v <= 0) return setError('Enter an amount.');
    if (sign === -1 && v > balance) return setError(`There's only ${formatINR(balance)} in this jar.`);
    await addToJar(jar.id, sign * v, sign === 1 ? 'Added' : 'Taken out');
    setAmount('');
    setError('');
    const fills = sign === 1 && jar.target && balance + v >= jar.target && balance < jar.target;
    onDone(sign === 1 ? (fills ? `${jar.name} is fully saved!` : `${formatINR(v)} into ${jar.name}`) : `${formatINR(v)} back to free money`, { celebrate: Boolean(fills) });
  }

  return (
    <>
      <div className="sheet-head">
        <h2>{jar.name}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <CloseIcon size={20} />
        </button>
      </div>
      <div className="form">
        <div className={`jar-hero ${jar.kind}`}>
          <JarGlass pct={pct ?? Math.min(100, balance > 0 ? 35 : 0)} icon={jar.icon} />
          <div>
            <div className="jar-hero-amt num">{formatINR(balance)}</div>
            <div className="hint">
              {jar.target ? `of ${formatINR(jar.target)}${need ? ` · ${formatINR(need)} to go` : ' · fully saved'}` : 'saved so far'}
            </div>
            {jar.targetDate && <div className="hint">{pace ? `Put in about ${formatINR(pace)} a month to reach it by ${monthsLabel(jar.targetDate)}` : `Goal date ${monthsLabel(jar.targetDate)}`}</div>}
          </div>
        </div>

        {full && (
          <button type="button" className="btn gold block buy-btn" onClick={onBuy}>
            Buy it
          </button>
        )}

        <div className="pay-box field">
          <span className="field-label">Move money</span>
          <span className="money-input">
            <input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={need ? toInputString(need) : '500'} aria-label="Amount" />
          </span>
          <div className="hint">Free to spend right now: {formatINR(free)}</div>
          {error && <div className="error">{error}</div>}
          <div className="sheet-actions">
            <button type="button" className="btn ghost" onClick={() => move(-1)} disabled={balance <= 0}>
              Take out
            </button>
            <button type="button" className="btn" onClick={() => move(1)}>
              Put in
            </button>
          </div>
          {jar.kind === 'wish' && !full && (
            <button type="button" className="link-btn" onClick={onBuy}>
              Buy it now anyway
            </button>
          )}
        </div>

        {moves.length > 0 && (
          <div className="field">
            <span className="field-label">History</span>
            <div className="ledger">
              {moves
                .slice()
                .sort((a, b) => b.createdAt - a.createdAt)
                .map((m) => (
                  <div className="pay-row" key={m.id}>
                    <span>
                      <b className={`num ${m.amount > 0 ? 'plus' : ''}`}>
                        {m.amount > 0 ? '+' : '−'}
                        {formatINR(Math.abs(m.amount))}
                      </b>
                      <small>
                        {formatShort(m.date)} · {m.periodStart ? 'From a month’s savings' : m.note}
                      </small>
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        <button type="button" className="btn ghost block" onClick={onEdit}>
          Edit or delete
        </button>
      </div>
    </>
  );
}

function BuyForm({ jar, balance, free, onBack, onDone }: { jar: Jar; balance: number; free: number; onBack: () => void; onDone: Props['onDone'] }) {
  const [price, setPrice] = useState(toInputString(jar.target ?? balance));
  const [category, setCategory] = useState<CategoryId>('shopping');
  const p = parseINR(price) ?? 0;
  const extra = Math.max(0, p - balance);

  async function buy() {
    if (!p) return;
    const expense = await buyFromJar(jar, p, category, balance);
    onDone(`Bought ${jar.name}!`, {
      celebrate: true,
      undo: () => undoBuy(jar, expense.id),
    });
  }

  return (
    <>
      <div className="sheet-head">
        <h2>Buy {jar.name}</h2>
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Back">
          <CloseIcon size={20} />
        </button>
      </div>
      <div className="form">
        <label className="amount-big">
          <span>₹</span>
          <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="What it cost" />
        </label>
        <div className="receipt-lines">
          <div className="r-line">
            <span>From the jar</span>
            <i />
            <b>{formatINR(Math.min(balance, p))}</b>
          </div>
          {extra > 0 && (
            <div className="r-line">
              <span>From free money</span>
              <i />
              <b>{formatINR(extra)}</b>
            </div>
          )}
          {balance > p && (
            <div className="r-line">
              <span>Left over, back to free money</span>
              <i />
              <b>{formatINR(balance - p)}</b>
            </div>
          )}
        </div>
        {extra > free && <div className="error">That's more than your free money ({formatINR(free)}). You can still log it.</div>}
        <div className="field">
          <span className="field-label">File it under</span>
          <CategoryPicker value={category} onChange={setCategory} />
        </div>
        <div className="hint">It's logged as a spend, but since you saved for it, it won't count against your monthly limit.</div>
        <div className="sheet-actions">
          <button type="button" className="btn ghost" onClick={onBack}>
            Back
          </button>
          <button type="button" className="btn gold" onClick={buy} disabled={!p}>
            Bought it
          </button>
        </div>
      </div>
    </>
  );
}

/** A little glass jar that fills with gold to show progress. */
export function JarGlass({ pct, icon, size = 64 }: { pct: number; icon: IconName; size?: number }) {
  const h = 40 * (pct / 100);
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="jar-glass">
      <defs>
        <clipPath id="jarclip">
          <path d="M12 14h24v24a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V14Z" />
        </clipPath>
      </defs>
      <rect x="15" y="6" width="18" height="6" rx="2" fill="#141413" />
      <path d="M12 14h24v24a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V14Z" fill="#eef1ff" stroke="#141413" strokeWidth="2" />
      <g clipPath="url(#jarclip)">
        <motion.rect x="12" width="24" fill="#ffc928" initial={{ y: 44, height: 0 }} animate={{ y: 44 - h, height: h }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
        <motion.path d="M12 0q3-2 6 0t6 0 6 0 6 0v2H12Z" fill="#ffe08a" initial={{ y: 44 }} animate={{ y: 44 - h - 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      </g>
      <g transform="translate(16 21) scale(0.67)" color="#141413">
        <CategoryIcon icon={icon} size={24} />
      </g>
    </svg>
  );
}
