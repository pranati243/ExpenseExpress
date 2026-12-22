import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion, useAnimate } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { db, type Expense, type Phase, type Trip } from '../db';
import { computeStats, groupByDay, PHASE_LABEL, phaseOf, tripLength, tripStatus, type TripStats } from '../lib/calc';
import { useCategories } from '../lib/useCategories';
import type { Category, Subtype } from '../lib/categories';
import { daysBetween, formatDay, formatRange, todayISO } from '../lib/dates';
import { formatINR } from '../lib/money';
import AnimatedAmount from '../components/AnimatedAmount';
import ExpenseSheet from '../components/ExpenseSheet';
import RouteLine from '../components/RouteLine';
import { CategoryIcon, Coin, PlusIcon, TravelIcon, WalletIcon } from '../components/icons';
import TripHeader from '../components/TripHeader';
import Toast from '../components/Toast';
import { useToast } from '../components/useToast';
import { isSettled, restoreDeleted } from '../lib/ledger';

type Filter = 'all' | Phase;
const FILTERS: Filter[] = ['all', 'pre', 'during', 'post'];

export default function TripDashboard() {
  const { id = '' } = useParams();
  const trip = useLiveQuery(async () => (await db.trips.get(id)) ?? null, [id]);
  const expenses = useLiveQuery(() => db.expenses.where('tripId').equals(id).toArray(), [id]);
  const ious = useLiveQuery(() => db.ious.where('tripId').equals(id).toArray(), [id]);
  const categories = useCategories();
  const { toast, show, hide } = useToast();

  const [filter, setFilter] = useState<Filter>('all');
  const [sheet, setSheet] = useState<{ expense?: Expense } | null>(null);
  const [drops, setDrops] = useState<{ key: number; x: number; y: number }[]>([]);
  const [fabScope, animateFab] = useAnimate();

  const stats = useMemo(() => (trip && expenses && ious ? computeStats(trip, expenses, ious) : null), [trip, expenses, ious]);
  const visible = useMemo(() => {
    if (!trip || !expenses) return [];
    return filter === 'all' ? expenses : expenses.filter((e) => phaseOf(trip, e) === filter);
  }, [trip, expenses, filter]);
  const days = useMemo(() => groupByDay(visible), [visible]);

  if (trip === null) return <Navigate to="/trips" replace />;
  if (!trip || !expenses || !ious || !stats) return <div className="app" />;
  const openIous = ious.filter((i) => !isSettled(i)).length;

  function handleSaved(isNew: boolean) {
    setSheet(null);
    const r = fabScope.current?.getBoundingClientRect();
    if (isNew && r) setDrops((d) => [...d, { key: Date.now(), x: r.left + r.width / 2, y: r.top + r.height / 2 }]);
  }

  function coinLanded(key: number) {
    setDrops((d) => d.filter((k) => k.key !== key));
    if (fabScope.current) {
      animateFab(fabScope.current, { scale: [1, 0.82, 1.12, 1] }, { duration: 0.45 });
    }
  }

  return (
    <div className="app">
      <TripHeader trip={trip} active="logbook" openCount={openIous} />

      {tripStatus(trip) === 'completed' && (
        <Link to={`/trip/${trip.id}/wrapup`} replace className="landed">
          <span className="landed-stamp">Landed</span>
          <span>
            <b>Your trip is over</b>
            <small>See where every rupee went, and what you saved</small>
          </span>
          <span className="landed-go">Wrap-up</span>
        </Link>
      )}

      <Hero trip={trip} stats={stats} />

      <div className="stats">
        <Stat k="Per day" v={stats.perDay ? formatINR(stats.perDay) : '—'} />
        <Stat k="Pre-trip" v={formatINR(stats.byPhase.pre)} />
        <Stat k="Entries" v={String(expenses.length)} />
      </div>

      {stats.wallets.length > 0 && (
        <>
          <div className="section-label">Wallets</div>
          <div className="wallets">
            {stats.wallets.map((w) => {
              const used = w.starting > 0 ? Math.min(1, Math.max(0, (w.starting - w.left) / w.starting)) : 0;
              return (
                <div className="wallet" key={w.id}>
                  <div className="wallet-head">
                    <WalletIcon kind={w.kind} size={18} />
                    {w.name}
                  </div>
                  <div className={`wallet-left num ${w.left < 0 ? 'neg' : ''}`}>{formatINR(w.left)}</div>
                  <div className="wallet-of">
                    {w.starting > 0 ? `left of ${formatINR(w.starting)}` : `${formatINR(w.spent)} spent`}
                    {w.received > 0 && <span className="wallet-back"> · +{formatINR(w.received)} back</span>}
                  </div>
                  {w.starting > 0 && (
                    <div className="meter">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(1 - used) * 100}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        style={{ background: w.left < 0 ? 'var(--stamp)' : undefined }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="section-label">Logbook</div>
      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button key={f} role="tab" className="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>
            {filter === f && <motion.span layoutId="filter-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            {f === 'all' ? 'All' : PHASE_LABEL[f]}
            <small>{formatINR(f === 'all' ? stats.spent : stats.byPhase[f])}</small>
          </button>
        ))}
      </div>

      {days.length === 0 ? (
        <div className="timeline-empty">
          {expenses.length === 0 ? (
            <>
              <Coin size={44} />
              <p>Nothing logged yet. Tap the coin to drop in your first spend, even pre-trip bookings count.</p>
            </>
          ) : (
            <p>No {filter === 'all' ? '' : PHASE_LABEL[filter as Phase].toLowerCase()} spends yet.</p>
          )}
        </div>
      ) : (
        <AnimatePresence initial={false}>
          {days.map((d) => (
            <motion.section className="day" key={d.date} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="day-head">
                <div className="day-title">
                  {formatDay(d.date)}
                  <small>{dayTag(trip, d.date)}</small>
                </div>
                <div className="day-total num">{formatINR(d.total)}</div>
              </div>
              <div className="ledger">
                <AnimatePresence initial={false}>
                  {d.items.map((e) => (
                    <motion.div key={e.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                      <ExpenseRow trip={trip} expense={e} cat={categories.get(e.category)} type={categories.getSubtype(e.subtypeId)} onOpen={() => setSheet({ expense: e })} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.section>
          ))}
        </AnimatePresence>
      )}

      <motion.button
        ref={fabScope}
        className="fab"
        aria-label="Add expense"
        onClick={() => setSheet({})}
        whileTap={{ scale: 0.9 }}
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.2 }}
      >
        <PlusIcon size={30} strokeWidth={2.4} />
      </motion.button>

      {drops.map((d) => (
        <CoinDrop key={d.key} x={d.x} y={d.y} onDone={() => coinLanded(d.key)} />
      ))}

      <Toast toast={toast} onHide={hide} />

      <AnimatePresence>
        {sheet && (
          <ExpenseSheet
            key={sheet.expense?.id ?? 'new'}
            trip={trip}
            expense={sheet.expense}
            onClose={() => setSheet(null)}
            onSaved={handleSaved}
            onDeleted={(snap) => show(`Deleted ${snap.expense.note ? `"${snap.expense.note}"` : 'that spend'}`, () => restoreDeleted(snap))}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function Hero({ trip, stats }: { trip: Trip; stats: TripStats }) {
  const status = tripStatus(trip);
  const length = tripLength(trip);
  const today = todayISO();
  const when =
    status === 'upcoming'
      ? `Departs in ${daysBetween(today, trip.startDate)} day${daysBetween(today, trip.startDate) === 1 ? '' : 's'}`
      : status === 'ongoing'
        ? `Day ${stats.dayNumber} of ${length}`
        : `${length} day${length === 1 ? '' : 's'} · landed`;

  const used = stats.budgetUsed ?? 0;
  const over = stats.budgetLeft !== null && stats.budgetLeft < 0;
  const pct = Math.min(used, 1) * 100;
  const tone = over ? 'over' : used >= 0.8 ? 'warn' : '';

  return (
    <motion.div className="hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
      <div className="hero-top">
        <span>{formatRange(trip.startDate, trip.endDate)}</span>
        <span className={`stamp ${status}`}>{when}</span>
      </div>
      <div style={{ position: 'relative', zIndex: 1 }}>
        <RouteLine from={trip.from} to={trip.to} mode={trip.mode} />
      </div>

      <div className="hero-spent">
        <div>
          <div className="label">Spent so far</div>
          <AnimatedAmount value={stats.spent} className="big" />
        </div>
        {stats.budgetLeft !== null && (
          <div className="right">
            {over ? 'Over budget by' : 'Left in budget'}
            <b className={`num ${over ? 'over' : ''}`}>{formatINR(Math.abs(stats.budgetLeft))}</b>
          </div>
        )}
      </div>

      {trip.budget > 0 && (
        <>
          <div className="flight" aria-label={`${Math.round(used * 100)}% of budget used`}>
            <div className="flight-track" />
            <div className="flight-start" />
            <motion.div
              className={`flight-done ${tone}`}
              initial={{ width: 0 }}
              animate={{ width: `calc(${pct}% - ${(pct / 100) * 16}px)` }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            />
            <div className="flight-end" />
            <motion.div
              className="flight-plane"
              initial={{ left: '0%' }}
              animate={{ left: `calc(${pct}% - ${(pct / 100) * 16}px)` }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.div animate={{ y: [0, -2, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
                <TravelIcon mode={trip.mode} size={26} style={{ color: over ? '#f0a08e' : '#fff' }} />
              </motion.div>
            </motion.div>
          </div>
          <div className="flight-legend">
            <span>{Math.round(used * 100)}% of {formatINR(trip.budget)}</span>
            <span>{stats.startingTotal > 0 ? `Carrying ${formatINR(stats.startingTotal)}` : 'Budget'}</span>
          </div>
        </>
      )}

      {(stats.youOwe > 0 || stats.owedToYou > 0) && (
        <Link to={`/trip/${trip.id}/ledger`} replace className="hero-owe">
          {stats.youOwe > 0 && (
            <span className="out">
              You owe <b className="num">{formatINR(stats.youOwe)}</b>
            </span>
          )}
          {stats.owedToYou > 0 && (
            <span className="in">
              Owed to you <b className="num">{formatINR(stats.owedToYou)}</b>
            </span>
          )}
        </Link>
      )}
    </motion.div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="stat">
      <div className="k">{k}</div>
      <div className="v num">{v}</div>
    </div>
  );
}

function ExpenseRow({ trip, expense, cat, type, onOpen }: { trip: Trip; expense: Expense; cat: Category; type?: Subtype; onOpen: () => void }) {
  // The title already says the type or category when there's no note, so the sub line skips repeating it.
  const subKind = expense.note ? (type ? `${cat.label} · ${type.label}` : cat.label) : type ? cat.label : null;
  const wallet = trip.wallets.find((w) => w.id === expense.walletId);
  const split = expense.split;
  const ways = split?.shares.length ?? 0;
  const owedPart = split ? split.shares.filter((s) => s.who === 'me').reduce((a, s) => a + s.amount, 0) - expense.amount : 0;
  return (
    <button className="entry" onClick={onOpen}>
      <span className="entry-icon" style={{ '--c': cat.color } as React.CSSProperties}>
        <CategoryIcon icon={type?.icon ?? cat.icon} size={20} />
      </span>
      <span className="entry-main">
        <span className="entry-title" style={{ display: 'block' }}>
          {expense.note || type?.label || cat.label}
        </span>
        <span className="entry-sub">
          {subKind}
          {subKind && wallet ? ' · ' : null}
          {wallet && (
            <>
              <WalletIcon kind={wallet.kind} size={13} /> {wallet.name}
            </>
          )}
          {expense.phaseOverride && ` · ${PHASE_LABEL[expense.phaseOverride]}`}
        </span>
        {split && (
          <span className="entry-tag">
            {ways === 1 ? 'Paid for others' : `Split ${ways} ways`} of {formatINR(split.total)}
            {owedPart > 0 ? ` · you owe ${formatINR(owedPart)}` : ''}
          </span>
        )}
        {expense.iouId && <span className="entry-tag">Repayment</span>}
      </span>
      <span className={`entry-amt num ${expense.amount === 0 ? 'zero' : ''}`}>{formatINR(expense.amount)}</span>
    </button>
  );
}

function dayTag(trip: Trip, date: string): string {
  if (date < trip.startDate) return 'Pre-trip';
  if (date > trip.endDate) return 'Post-trip';
  return `Day ${daysBetween(trip.startDate, date) + 1}`;
}

/** A rupee coin that falls from the top of the screen and lands in the add button. */
function CoinDrop({ x, y, onDone }: { x: number; y: number; onDone: () => void }) {
  const endX = x - 22;
  const endY = y - 22;
  const startX = window.innerWidth / 2 - 22;

  return (
    <motion.div
      className="coin-drop"
      initial={{ x: startX, y: -60, rotateY: 0, scale: 1.3 }}
      animate={{ x: [startX, (startX + endX) / 2, endX], y: [-60, endY * 0.45, endY], rotateY: 720, scale: [1.3, 1.1, 0.5], opacity: [1, 1, 0] }}
      transition={{ duration: 0.85, ease: 'easeIn', times: [0, 0.5, 1] }}
      onAnimationComplete={onDone}
    >
      <Coin size={44} />
    </motion.div>
  );
}
