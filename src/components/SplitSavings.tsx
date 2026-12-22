import { useState } from 'react';
import { Link } from 'react-router';
import { db, newId, type Jar, type JarMove } from '../db';
import { todayISO } from '../lib/dates';
import { suggestSplit } from '../lib/jars';
import { formatINR, parseINR, toInputString } from '../lib/money';
import type { MonthWrap } from '../lib/monthly';
import { JarGlass } from './JarSheet';

/** At the end of a month: "You saved ₹X, here's a suggested split into your jars." You confirm or change it. */
export default function SplitSavings({
  w,
  jars,
  balances,
  moves,
  free,
  onDone,
}: {
  w: MonthWrap;
  jars: Jar[];
  balances: Map<string, number>;
  moves: JarMove[];
  free: number;
  onDone: (message: string) => void;
}) {
  // Wishes first, as the suggestion fills them first.
  const open = jars.filter((j) => !j.doneAt).sort((a, b) => (a.kind === b.kind ? a.createdAt - b.createdAt : a.kind === 'wish' ? -1 : 1));
  const already = moves.filter((m) => m.periodStart === w.period.start);
  const available = Math.max(0, Math.min(w.saved, free));
  const [amounts, setAmounts] = useState<Record<string, string>>(() => {
    const s = suggestSplit(available, open, balances, todayISO());
    return Object.fromEntries(open.map((j) => [j.id, s.get(j.id) ? toInputString(s.get(j.id)!) : '']));
  });
  const [busy, setBusy] = useState(false);

  if (already.length > 0) {
    const total = already.reduce((s, m) => s + m.amount, 0);
    return (
      <div className="split-done">
        <JarGlass pct={70} icon="gift" size={34} />
        <span>
          {formatINR(total)} of this month's savings went into {new Set(already.map((m) => m.jarId)).size} jar
          {new Set(already.map((m) => m.jarId)).size === 1 ? '' : 's'}. <Link to="/goals">See goals</Link>
        </span>
      </div>
    );
  }
  if (!w.done || w.saved <= 0) return null;
  if (open.length === 0) {
    return (
      <div className="split-done">
        <span>
          You saved {formatINR(w.saved)} this month. <Link to="/goals">Add a wish or piggy bank</Link> and next time I'll suggest how to split it.
        </span>
      </div>
    );
  }

  const picked = open.map((j) => ({ j, v: parseINR(amounts[j.id] ?? '') ?? 0 }));
  const total = picked.reduce((s, x) => s + x.v, 0);
  const over = total > available;

  async function apply() {
    setBusy(true);
    const now = Date.now();
    const rows = picked.filter((x) => x.v > 0);
    await db.jarMoves.bulkAdd(rows.map((x, i) => ({ id: newId(), jarId: x.j.id, amount: x.v, date: todayISO(), note: 'From a month’s savings', periodStart: w.period.start, createdAt: now + i })));
    onDone(`${formatINR(total)} put into ${rows.length} jar${rows.length === 1 ? '' : 's'}`);
  }

  return (
    <section className="split-card">
      <h2>Split what you saved</h2>
      <p className="split-left">
        You saved {formatINR(w.saved)} this month{available < w.saved ? `; ${formatINR(available)} of it is still free to set aside` : ''}. Here's a suggestion: wishes first, then piggy banks. Change any amount.
      </p>
      {picked.map(({ j }) => (
        <div className="split-row" key={j.id}>
          <JarGlass pct={j.target ? Math.min(100, ((balances.get(j.id) ?? 0) / j.target) * 100) : 30} icon={j.icon} size={38} />
          <span className="top-main">
            <b>{j.name}</b>
            <small>{j.target ? `${formatINR(balances.get(j.id) ?? 0)} of ${formatINR(j.target)}` : `${formatINR(balances.get(j.id) ?? 0)} saved`}</small>
          </span>
          <span className="money-input">
            <input
              className="input"
              inputMode="decimal"
              value={amounts[j.id] ?? ''}
              placeholder="0"
              onChange={(e) => setAmounts((a) => ({ ...a, [j.id]: e.target.value }))}
              aria-label={`Amount for ${j.name}`}
            />
          </span>
        </div>
      ))}
      <div className={`split-left ${over ? 'error' : ''}`}>
        {over ? `That's ${formatINR(total - available)} more than you can set aside.` : `${formatINR(total)} into jars · ${formatINR(available - total)} stays free`}
      </div>
      <button type="button" className="btn gold block" disabled={busy || over || total <= 0} onClick={apply}>
        Put {formatINR(total)} in jars
      </button>
    </section>
  );
}
