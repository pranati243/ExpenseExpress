import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { db, type Recurring, type Trip } from '../db';
import { dueBetween } from '../lib/recurring';
import { summarise } from '../lib/balance';
import { daysBetween, formatDay, todayISO, toISO } from '../lib/dates';
import { formatINR, formatINRShort } from '../lib/money';
import { itemCreated, itemId, type MoneyItem } from '../lib/moneyItems';
import { useCategories } from '../lib/useCategories';
import { useProfile } from '../lib/useProfile';
import EntrySheet, { type EntryTarget } from '../components/EntrySheet';
import MoneyRow from '../components/MoneyRow';
import TabBar from '../components/TabBar';
import CoinDrop from '../components/CoinDrop';
import Toast from '../components/Toast';
import { useToast } from '../components/useToast';
import { BackIcon, PlusIcon, TravelIcon } from '../components/icons';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface DayCell {
  date: string;
  spent: number;
  trips: number;
  moneyIn: number;
}

export default function Calendar() {
  const profile = useProfile();
  const navigate = useNavigate();
  const expenses = useLiveQuery(() => db.expenses.toArray(), []);
  const incomes = useLiveQuery(() => db.incomes.toArray(), []);
  const trips = useLiveQuery(() => db.trips.toArray(), []);
  const rules = useLiveQuery(() => db.recurring.toArray(), []);
  const categories = useCategories();
  const today = todayISO();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [selected, setSelected] = useState(today);
  const [sheet, setSheet] = useState<EntryTarget | null>(null);
  const { toast, show, hide } = useToast();
  const [drops, setDrops] = useState<{ key: number; x: number; y: number }[]>([]);
  /** Drop a coin into the add button after logging something new. */
  const dropCoin = () => {
    const r = document.querySelector('.fab')?.getBoundingClientRect();
    if (r) setDrops((d) => [...d, { key: Date.now(), x: r.left + r.width / 2, y: r.top + r.height / 2 }]);
  };

  const view = useMemo(() => {
    if (!expenses || !incomes) return null;
    const first = new Date(month.y, month.m, 1);
    const last = new Date(month.y, month.m + 1, 0);
    const range = { start: toISO(first), end: toISO(last) };
    const cells = new Map<string, DayCell>();
    for (let d = 1; d <= last.getDate(); d++) {
      const date = toISO(new Date(month.y, month.m, d));
      cells.set(date, { date, spent: 0, trips: 0, moneyIn: 0 });
    }
    for (const e of expenses) {
      const c = cells.get(e.date);
      if (!c) continue;
      if (e.tripId) c.trips += e.amount;
      else if (!e.fromJarId) c.spent += e.amount;
    }
    for (const i of incomes) {
      const c = cells.get(i.date);
      if (c && !i.adjustment) c.moneyIn += i.amount;
    }
    // What's scheduled from today on: autopays and income not added yet.
    const due = new Map<string, Recurring[]>();
    const from = range.start > today ? range.start : today;
    for (const r of rules ?? []) {
      if (r.paused) continue;
      for (const d of dueBetween(r, from, range.end)) due.set(d, [...(due.get(d) ?? []), r]);
    }
    const lead = (first.getDay() + 6) % 7; // Monday first
    const maxSpend = Math.max(1, ...[...cells.values()].map((c) => c.spent));
    return { cells: [...cells.values()], lead, maxSpend, due, summary: summarise(range, expenses, incomes) };
  }, [expenses, incomes, month, rules, today]);

  const dayItems = useMemo<MoneyItem[]>(() => {
    if (!expenses || !incomes) return [];
    return [
      ...expenses.filter((e) => e.date === selected).map((e) => ({ type: 'out' as const, e })),
      ...incomes.filter((i) => i.date === selected).map((i) => ({ type: 'in' as const, i })),
    ].sort((a, b) => itemCreated(b) - itemCreated(a));
  }, [expenses, incomes, selected]);

  if (profile === null) return <Navigate to="/welcome" replace />;
  if (!profile || !view || !trips) return <div className="app" />;

  const tripById = new Map<string, Trip>(trips.map((t) => [t.id, t]));
  const tripOn = (date: string) => trips.find((t) => date >= t.startDate && date <= t.endDate);
  const selectedTrip = tripOn(selected);
  const title = new Date(month.y, month.m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const step = (by: number) =>
    setMonth(({ y, m }) => {
      const d = new Date(y, m + by, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <div className="app with-tabbar">
      <header className="cal-head">
        <button className="icon-btn" onClick={() => step(-1)} aria-label="Previous month">
          <BackIcon size={20} />
        </button>
        <h1>{title}</h1>
        <button className="icon-btn flip" onClick={() => step(1)} aria-label="Next month">
          <BackIcon size={20} />
        </button>
      </header>

      <Link to="/month" className="link-btn" style={{ display: 'inline-block', marginBottom: 10 }}>
        This month's wrap-up
      </Link>

      <div className="stats">
        <div className="stat">
          <div className="k">Came in</div>
          <div className="v num in">+{formatINRShort(view.summary.moneyIn)}</div>
        </div>
        <div className="stat">
          <div className="k">Spent</div>
          <div className="v num">{formatINRShort(view.summary.spent)}</div>
        </div>
        <div className="stat">
          <div className="k">Trips</div>
          <div className="v num">{formatINRShort(view.summary.trips)}</div>
        </div>
      </div>

      <div className="cal-grid" role="grid" aria-label={title}>
        {WEEKDAYS.map((w) => (
          <div key={w} className="cal-wd" role="columnheader">
            {w}
          </div>
        ))}
        {Array.from({ length: view.lead }, (_, i) => (
          <div key={'pad' + i} />
        ))}
        {view.cells.map((c) => {
          const day = Number(c.date.slice(8));
          const heat = c.spent / view.maxSpend;
          return (
            <button
              key={c.date}
              type="button"
              role="gridcell"
              aria-selected={selected === c.date}
              aria-label={`${formatDay(c.date)}: spent ${formatINR(c.spent)}${c.moneyIn ? `, money in ${formatINR(c.moneyIn)}` : ''}${c.trips ? `, trips ${formatINR(c.trips)}` : ''}`}
              className={`cal-cell ${c.date === today ? 'today' : ''} ${selected === c.date ? 'sel' : ''} ${c.date > today ? 'future' : ''} ${tripOn(c.date) ? 'in-trip' : ''}`}
              onClick={() => setSelected(c.date)}
            >
              {c.spent > 0 && <span className="cal-heat" style={{ opacity: 0.12 + heat * 0.4 }} />}
              <span className="cal-num">{day}</span>
              {c.spent > 0 && <span className="cal-amt">{formatINRShort(Math.round(c.spent / 100) * 100).replace('₹', '')}</span>}
              <span className="cal-dots">
                {c.moneyIn > 0 && <i className="dot in" />}
                {c.trips > 0 && <i className="dot trip" />}
                {view.due.get(c.date)?.some((r) => r.kind === 'out') && <i className="dot due" />}
                {view.due.get(c.date)?.some((r) => r.kind === 'in') && <i className="dot due-in" />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="cal-legend">
        <span>
          <i className="dot in" /> money in
        </span>
        <span>
          <i className="dot trip" /> trip spend
        </span>
        <span>
          <i className="dot due" /> autopay due
        </span>
        <span>
          <i className="trip-bar" /> trip days
        </span>
        <span>darker = spent more</span>
      </div>

      <div className="section-label">{selected === today ? 'Today' : formatDay(selected)}</div>
      {selectedTrip && (
        <Link to={`/trip/${selectedTrip.id}`} className="trip-now" style={{ marginTop: 0, marginBottom: 10 }}>
          <span className="trip-now-icon">
            <TravelIcon mode={selectedTrip.mode} size={20} />
          </span>
          <span className="trip-now-main">
            <b>{selectedTrip.name}</b>
            <small>Day {daysBetween(selectedTrip.startDate, selected) + 1} of the trip</small>
          </span>
          <span className="landed-go">Open</span>
        </Link>
      )}
      {(view.due.get(selected) ?? []).length > 0 && (
        <div className="coming-up" style={{ marginTop: 0, marginBottom: 10 }}>
          <div className="coming-head">
            <span>Scheduled</span>
            <Link to="/autopays">Autopays</Link>
          </div>
          {view.due.get(selected)!.map((r) => (
            <div key={r.id} className={`coming-row ${r.kind}`}>
              <span className="coming-date">{r.kind === 'in' ? 'Comes in' : 'Autopay'}</span>
              <span className="coming-label">{r.label}</span>
              <b className="num">
                {r.kind === 'in' ? '+' : '−'}
                {formatINR(r.amount)}
              </b>
            </div>
          ))}
        </div>
      )}
      {dayItems.length === 0 ? (
        (view.due.get(selected) ?? []).length === 0 && <div className="timeline-empty small">Nothing on this day.</div>
      ) : (
        <motion.div className="ledger" key={selected} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          {dayItems.map((m) => {
            const trip = m.type === 'out' && m.e.tripId ? tripById.get(m.e.tripId) : undefined;
            return (
              <MoneyRow
                key={itemId(m)}
                item={m}
                cat={m.type === 'out' ? categories.get(m.e.category) : undefined}
                type={m.type === 'out' ? categories.getSubtype(m.e.subtypeId) : undefined}
                trip={trip}
                onOpen={() => {
                  if (trip) navigate(`/trip/${trip.id}`);
                  else setSheet(m.type === 'out' ? { kind: 'out', expense: m.e } : { kind: 'in', income: m.i });
                }}
              />
            );
          })}
        </motion.div>
      )}

      <motion.button className="fab above-tabbar" aria-label={`Add to ${formatDay(selected)}`} onClick={() => setSheet({ kind: 'out' })} whileTap={{ scale: 0.9 }}>
        <PlusIcon size={30} strokeWidth={2.4} />
      </motion.button>

      <TabBar />
      {drops.map((d) => (
        <CoinDrop key={d.key} x={d.x} y={d.y} onDone={() => setDrops((all) => all.filter((x) => x.key !== d.key))} />
      ))}
      <Toast toast={toast} onHide={hide} />
      <AnimatePresence>
        {sheet && (
          <EntrySheet
            key={sheet.kind === 'out' ? (sheet.expense?.id ?? 'new') : (sheet.income?.id ?? 'new-in')}
            target={sheet}
            defaultDate={selected}
            onClose={() => setSheet(null)}
            onSaved={(m, isNew) => {
              setSheet(null);
              show(m);
              if (isNew) dropCoin();
            }}
            onDeleted={(m, undo) => {
              setSheet(null);
              show(m, undo);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
