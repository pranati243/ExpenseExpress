import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { db } from '../db';
import { cashInHand, currentBalance, summarise } from '../lib/balance';
import { addDaysISO, daysBetween, formatDay, formatShort, fromISO } from '../lib/dates';
import { formatINR } from '../lib/money';
import { groupItemsByDay, itemCreated, itemDate, itemId, type MoneyItem } from '../lib/moneyItems';
import { formatPeriod, inPeriod, periodOf, shiftPeriod } from '../lib/periods';
import { safeToSpend } from '../lib/monthly';
import { jarMoney, totalInJars } from '../lib/jars';
import LimitCard from '../components/LimitCard';
import CashSheet from '../components/CashSheet';
import PlanSheet from '../components/PlanSheet';
import { dueBetween } from '../lib/recurring';
import { useCategories } from '../lib/useCategories';
import { useProfile } from '../lib/useProfile';
import { useHour, useToday } from '../lib/useToday';
import AnimatedAmount from '../components/AnimatedAmount';
import EntrySheet, { type EntryTarget } from '../components/EntrySheet';
import MoneyRow from '../components/MoneyRow';
import PurseSheet from '../components/PurseSheet';
import Sticker from '../components/Sticker';
import CoinDrop from '../components/CoinDrop';
import Toast from '../components/Toast';
import Fab from '../components/Fab';
import { useToast } from '../components/useToast';
import { CategoryIcon, CloseIcon, Coin, PouchIcon, SearchIcon, TravelIcon } from '../components/icons';
import { incomeSource } from '../lib/income';
import { matches } from '../lib/search';
import { lastBackupAt } from '../lib/prefs';
import { PageLoading } from '../components/LoadingCoin';

function greeting(h: number): string {
  return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const profile = useProfile();
  const today = useToday();
  const hour = useHour();
  const navigate = useNavigate();
  const expenses = useLiveQuery(() => db.expenses.toArray(), []);
  const incomes = useLiveQuery(() => db.incomes.toArray(), []);
  const ious = useLiveQuery(() => db.ious.toArray(), []);
  const rules = useLiveQuery(() => db.recurring.toArray(), []);
  const trips = useLiveQuery(() => db.trips.toArray(), []);
  const friendIous = useLiveQuery(() => db.ious.filter((i) => !i.tripId).toArray(), []);
  const inJars = useLiveQuery(async () => {
    const [jars, moves, trips, exps] = await Promise.all([db.jars.toArray(), db.jarMoves.toArray(), db.trips.toArray(), db.expenses.toArray()]);
    return totalInJars(jars, jarMoney(moves, trips, exps, today));
  }, [today]) ?? 0;
  const categories = useCategories();
  const [sheet, setSheet] = useState<EntryTarget | null>(null);
  const [query, setQuery] = useState('');
  const [purseOpen, setPurseOpen] = useState(false);
  const [cashOpen, setCashOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const { toast, show, hide } = useToast();
  const [drops, setDrops] = useState<{ key: number; x: number; y: number }[]>([]);
  /** Drop a coin into the add button after logging something new. */
  const dropCoin = () => {
    const r = document.querySelector('.fab')?.getBoundingClientRect();
    if (r) setDrops((d) => [...d, { key: Date.now(), x: r.left + r.width / 2, y: r.top + r.height / 2 }]);
  };
  const [backupAt] = useState(() => lastBackupAt());

  const data = useMemo(() => {
    if (!profile || !expenses || !incomes || !ious || !trips) return null;
    const balance = currentBalance(profile, expenses, incomes, ious, today);
    const cash = cashInHand(profile, expenses, incomes, ious, trips, today);
    const period = periodOf(today, profile.payday);
    const everyday: MoneyItem[] = [
      ...expenses.filter((e) => !e.tripId).map((e) => ({ type: 'out' as const, e })),
      ...incomes.map((i) => ({ type: 'in' as const, i })),
    ];
    return {
      balance,
      cash,
      bank: balance - (cash ?? 0),
      period,
      summary: summarise(period, expenses, incomes),
      days: groupItemsByDay(everyday),
      count: everyday.length,
      limit: profile.spendLimit && rules ? safeToSpend(profile.spendLimit, period, expenses, rules, today) : null,
      // In the first week of a new month, point to last month's wrap-up.
      lastMonth: (() => {
        if (daysBetween(period.start, today) > 6) return null;
        const prev = shiftPeriod(period, profile.payday, -1);
        const had = expenses.some((e) => !e.tripId && inPeriod(e.date, prev)) || incomes.some((i) => !i.adjustment && inPeriod(i.date, prev));
        return had ? prev : null;
      })(),
    };
  }, [profile, expenses, incomes, ious, trips, rules, today]);

  if (profile === null) return <Navigate to="/welcome" replace />;
  if (!profile || !data) return <PageLoading />;

  // Everything due in the next two weeks, money in and autopays together.
  const soonEnd = addDaysISO(today, 14);
  const comingUp = (rules ?? [])
    .filter((r) => !r.paused)
    .flatMap((r) => dueBetween(r, today, soonEnd).map((date) => ({ r, date })))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.r.kind === 'in' ? -1 : 1))
    .slice(0, 4);
  const autopayCount = (rules ?? []).filter((r) => r.kind === 'out').length;

  // The trip you're on, or the next one within a month.
  const tripNow = (trips ?? [])
    .filter((t) => t.endDate >= today && daysBetween(today, t.startDate) <= 30)
    .sort((a, b) => (a.startDate < b.startDate ? -1 : 1))[0];
  const tripSpent = tripNow ? (expenses ?? []).filter((e) => e.tripId === tripNow.id).reduce((s, e) => s + e.amount, 0) : 0;

  // Open IOUs with friends outside trips.
  let friendsOweYou = 0;
  let youOweFriends = 0;
  for (const i of friendIous ?? []) {
    const left = Math.max(0, i.amount - i.payments.reduce((s, p) => s + p.amount, 0));
    if (i.direction === 'owesMe') friendsOweYou += left;
    else youOweFriends += left;
  }

  // Phones can lose web-app data, so nudge for a backup once there's something worth keeping.
  const backupDays = backupAt ? Math.floor((fromISO(today).getTime() + 86_400_000 - backupAt) / 86_400_000) : null;
  const nudgeBackup = data.count + (trips?.length ?? 0) >= 5 && (backupDays === null || backupDays >= 14);

  const shownDays = limitDays(data.days, 12);

  // Search covers everything you've logged, trips included.
  const searching = query.trim() !== '';
  const tripById = new Map((trips ?? []).map((t) => [t.id, t]));
  const found: MoneyItem[] = !searching
    ? []
    : [...(expenses ?? []).map((e) => ({ type: 'out' as const, e })), ...(incomes ?? []).map((i) => ({ type: 'in' as const, i }))]
        .filter((m) =>
          m.type === 'out'
            ? matches(query, [m.e.note, categories.get(m.e.category).label, categories.getSubtype(m.e.subtypeId)?.label, m.e.tripId && tripById.get(m.e.tripId)?.name, formatINR(m.e.amount)])
            : matches(query, [m.i.note, incomeSource(m.i.source).label, 'money in', formatINR(m.i.amount)]),
        )
        .sort((a, b) => (itemDate(a) === itemDate(b) ? itemCreated(b) - itemCreated(a) : itemDate(a) < itemDate(b) ? 1 : -1));
  const foundDays = groupItemsByDay(found.slice(0, 60));

  const row = (m: MoneyItem) => {
    const trip = m.type === 'out' && m.e.tripId ? tripById.get(m.e.tripId) : undefined;
    return (
      <MoneyRow
        key={itemId(m)}
        item={m}
        trip={trip}
        cat={m.type === 'out' ? categories.get(m.e.category) : undefined}
        type={m.type === 'out' ? categories.getSubtype(m.e.subtypeId) : undefined}
        onOpen={() => (trip ? navigate(`/trip/${trip.id}`) : setSheet(m.type === 'out' ? { kind: 'out', expense: m.e } : { kind: 'in', income: m.i }))}
      />
    );
  };

  return (
    <div className="app with-tabbar">
      <header className="home-head">
        <div>
          <div className="home-hello">
            {greeting(hour)}, <em>{profile.name}</em>
          </div>
          <div className="home-date">
            {fromISO(today).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            <button type="button" className="purse-btn" onClick={() => setPurseOpen(true)} aria-label="Secret purse">
              <PouchIcon size={22} />
            </button>
          </div>
        </div>
        <Link to="/settings" className="home-avatar" aria-label="Settings">
          {profile.name.trim().charAt(0).toUpperCase()}
          <span className="avatar-gear">
            <GearIcon />
          </span>
        </Link>
      </header>

      <form
        className="home-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement | null)?.blur();
        }}
      >
        <label>
          <SearchIcon size={22} />
          <input type="text" inputMode="search" enterKeyHint="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your spends" aria-label="Search your spends" autoComplete="off" />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
              <CloseIcon size={18} />
            </button>
          )}
        </label>
      </form>

      {searching ? (
        <section aria-live="polite">
          <div className="search-count">
            {found.length === 0 ? `Nothing matches "${query.trim()}". Try a note, a category or an amount.` : `${found.length} result${found.length === 1 ? '' : 's'}${found.length > 60 ? ', newest 60 shown' : ''}`}
          </div>
          {foundDays.map((d) => (
            <section className="day" key={d.date}>
              <div className="day-head">
                <div className="day-title">{d.date === today ? 'Today' : formatDay(d.date)}</div>
              </div>
              <div className="ledger">{d.items.map(row)}</div>
            </section>
          ))}
        </section>
      ) : (
      <>

      <motion.section className="hero balance-card" style={{ '--chars': formatINR(data.balance).length } as React.CSSProperties} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="hero-top">
          <span>{data.cash === null ? 'In your account' : 'Bank and cash'}</span>
        </div>
        <Sticker name="coins" height={72} />
        <AnimatedAmount remember="balance" value={data.balance} className={`balance-big ${data.balance < 0 ? 'neg' : ''}`} />
        {inJars > 0 && (
          <Link to="/goals" className="free-line">
            Free to spend <b className="num">{formatINR(data.balance - inJars)}</b> · {formatINR(inJars)} in jars
          </Link>
        )}
        <button type="button" className="pockets" onClick={() => setCashOpen(true)}>
          {data.cash === null ? (
            <span>+ Add the cash you have</span>
          ) : (
            <>
              <span>
                Bank <b className="num">{formatINR(data.bank)}</b>
              </span>
              <span>
                Cash <b className="num">{formatINR(data.cash)}</b>
              </span>
            </>
          )}
        </button>
        <div className="period-label">{formatPeriod(data.period)}</div>
        <div className="period-stats">
          <div>
            <span>Came in</span>
            <b className="num in">+{formatINR(data.summary.moneyIn)}</b>
          </div>
          <div>
            <span>Spent</span>
            <b className="num">{formatINR(data.summary.spent)}</b>
          </div>
          {data.summary.trips > 0 && (
            <Link to="/trips" replace>
              <span>On trips</span>
              <b className="num">{formatINR(data.summary.trips)}</b>
            </Link>
          )}
        </div>
      </motion.section>

      <h2 className="home-title">What did you spend on?</h2>
      <div className="cat-rail">
        {categories.all.map((c) => (
          <button key={c.id} type="button" style={{ '--c': c.color } as React.CSSProperties} onClick={() => setSheet({ kind: 'out', category: c.id })} aria-label={`Log a spend: ${c.label}`}>
            <span>
              <CategoryIcon icon={c.icon} size={44} />
            </span>
            {c.label}
          </button>
        ))}
      </div>

      {data.lastMonth && (
        <Link to={`/month/${data.lastMonth.start}`} className="landed">
          <span className="landed-stamp">New month</span>
          <span>
            <b>Your {formatPeriod(data.lastMonth)} wrap-up is ready</b>
            <small>See what came in, where it went and what you saved</small>
          </span>
          <span className="landed-go">Open</span>
        </Link>
      )}

      {tripNow && (
        <Link to={`/trip/${tripNow.id}`} className="trip-now">
          <span className="trip-now-icon">
            <TravelIcon mode={tripNow.mode} size={22} />
          </span>
          <span className="trip-now-main">
            <b>{tripNow.startDate <= today ? `On trip: ${tripNow.name}` : tripNow.name}</b>
            <small>
              {tripNow.startDate <= today
                ? `Day ${daysBetween(tripNow.startDate, today) + 1} of ${daysBetween(tripNow.startDate, tripNow.endDate) + 1} · ${formatINR(tripSpent)} spent`
                : `Starts in ${daysBetween(today, tripNow.startDate)} day${daysBetween(today, tripNow.startDate) === 1 ? '' : 's'} · ${formatINR(tripSpent)} spent before`}
            </small>
          </span>
          <span className="landed-go">Open</span>
        </Link>
      )}

      <LimitCard s={data.limit} onSetLimit={() => setPlanOpen(true)} />

      <section className="coming-up">
        <div className="coming-head">
          <span>Coming up</span>
          <Link to="/autopays">{autopayCount ? `Autopays (${autopayCount})` : 'Add autopays'}</Link>
        </div>
        {comingUp.length === 0 ? (
          <div className="coming-empty">
            {autopayCount ? 'Nothing due in the next two weeks.' : 'Rent, subscriptions, a phone recharge? Add them once and they pay themselves.'}
          </div>
        ) : (
          comingUp.map(({ r, date }) => (
            <div key={r.id + date} className={`coming-row ${r.kind}`}>
              <span className="coming-date">{date === today ? 'Today' : formatShort(date)}</span>
              <span className="coming-label">{r.label}</span>
              <b className="num">
                {r.kind === 'in' ? '+' : '−'}
                {formatINR(r.amount)}
              </b>
            </div>
          ))
        )}
      </section>

      {(friendsOweYou > 0 || youOweFriends > 0) && (
        <Link to="/friends" className="hero-owe friends-owe">
          {friendsOweYou > 0 && (
            <span className="in">
              Friends owe you <b className="num">{formatINR(friendsOweYou)}</b>
            </span>
          )}
          {youOweFriends > 0 && (
            <span className="out">
              You owe friends <b className="num">{formatINR(youOweFriends)}</b>
            </span>
          )}
        </Link>
      )}

      {nudgeBackup && (
        <Link to="/settings" className="backup-nudge">
          {backupDays === null ? 'You haven’t backed up yet.' : `Last backup ${backupDays} days ago.`} Save a copy so nothing's lost if your phone clears the app.
          <b>Back up</b>
        </Link>
      )}

      <div className="section-label">Recent</div>
      {data.count === 0 ? (
        <div className="timeline-empty">
          <Coin size={44} />
          <p>Nothing logged yet. Tap the coin to add a spend, or money that came in.</p>
        </div>
      ) : (
        <>
          <AnimatePresence initial={false}>
            {shownDays.map((d) => (
              <motion.section className="day" key={d.date} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="day-head">
                  <div className="day-title">{d.date === today ? 'Today' : formatDay(d.date)}</div>
                </div>
                <div className="ledger">
                  {d.items.map(row)}
                </div>
              </motion.section>
            ))}
          </AnimatePresence>
          {shownDays.length < data.days.length && (
            <button type="button" className="btn ghost block" style={{ marginTop: 14 }} onClick={() => navigate('/calendar')}>
              See everything in the calendar
            </button>
          )}
        </>
      )}

      </>
      )}

      <Fab label="Add a spend or money in" onClick={() => setSheet({ kind: 'out' })} />

      {drops.map((d) => (
        <CoinDrop key={d.key} x={d.x} y={d.y} onDone={() => setDrops((all) => all.filter((x) => x.key !== d.key))} />
      ))}
      <Toast toast={toast} onHide={hide} />

      <AnimatePresence>
        {purseOpen && (
          <PurseSheet
            profile={profile}
            bank={data.bank}
            cash={data.cash}
            onClose={() => setPurseOpen(false)}
            onDone={(m, undo) => {
              setPurseOpen(false);
              show(m, undo);
            }}
          />
        )}
        {cashOpen && (
          <CashSheet
            bank={data.bank}
            cash={data.cash}
            onClose={() => setCashOpen(false)}
            onDone={(m, undo) => {
              setCashOpen(false);
              show(m, undo);
            }}
          />
        )}
        {planOpen && (
          <PlanSheet
            profile={profile}
            onClose={() => setPlanOpen(false)}
            onDone={(m) => {
              setPlanOpen(false);
              show(m);
            }}
          />
        )}
        {sheet && (
          <EntrySheet
            key={sheet.kind === 'out' ? (sheet.expense?.id ?? 'new-out') : (sheet.income?.id ?? 'new-in')}
            target={sheet}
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

/** Keep the home list short: whole days until about `max` entries. */
function limitDays<T extends { items: unknown[] }>(days: T[], max: number): T[] {
  const out: T[] = [];
  let n = 0;
  for (const d of days) {
    if (n >= max) break;
    out.push(d);
    n += d.items.length;
  }
  return out;
}

function GearIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </svg>
  );
}
