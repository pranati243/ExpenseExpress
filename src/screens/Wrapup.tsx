import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { useMemo, useRef } from 'react';
import { Navigate, useParams } from 'react-router';
import { db, type Expense, type Trip } from '../db';
import { placeCode } from '../lib/calc';
import { useCategories } from '../lib/useCategories';
import { formatDay, formatRange, formatShort } from '../lib/dates';
import { isSettled, personName } from '../lib/ledger';
import { formatINR } from '../lib/money';
import { initials } from '../lib/people';
import { computeWrapup, type Wrapup as WrapupData } from '../lib/wrapup';
import AnimatedAmount from '../components/AnimatedAmount';
import CoinShower from '../components/CoinShower';
import { DayColumns, Meter, PhaseBar, RankedBars } from '../components/charts';
import { CategoryIcon, WalletIcon } from '../components/icons';
import TripHeader from '../components/TripHeader';
import { Kpi, Line, Section, ShareBlock } from '../components/WrapParts';
import { PageLoading } from '../components/LoadingCoin';

export default function Wrapup() {
  const { id = '' } = useParams();
  const trip = useLiveQuery(async () => (await db.trips.get(id)) ?? null, [id]);
  const expenses = useLiveQuery(() => db.expenses.where('tripId').equals(id).toArray(), [id]);
  const ious = useLiveQuery(() => db.ious.where('tripId').equals(id).toArray(), [id]);
  const data = useMemo(() => (trip && expenses && ious ? computeWrapup(trip, expenses, ious) : null), [trip, expenses, ious]);
  const sheetRef = useRef<HTMLDivElement>(null);
  const categories = useCategories();

  if (trip === null) return <Navigate to="/trips" replace />;
  if (!trip || !expenses || !ious || !data) return <PageLoading />;

  const openIous = ious.filter((i) => !isSettled(i)).length;
  const paidWith = data.wallets.filter((w) => w.spent > 0).sort((a, b) => b.spent - a.spent);
  const paidTotal = paidWith.reduce((s, w) => s + w.spent, 0);
  const detailOf = (e: Expense) => {
    const t = categories.getSubtype(e.subtypeId);
    return {
      key: e.id,
      title: e.note || t?.label || categories.get(e.category).label,
      sub: `${formatShort(e.date)}${e.split ? ' · your share' : ''}${e.letGo ? ' · let go' : e.iouId ? ' · paid back' : ''}`,
      value: e.amount,
    };
  };

  return (
    <div className="app">
      <TripHeader trip={trip} active="wrapup" openCount={openIous} />
      {/* Outside the receipt: its thud animation and torn-edge mask would trap and clip the coins. */}
      {data.status === 'completed' && data.saved !== null && data.saved > 0 && <CoinShower />}

      <div ref={sheetRef} className="wrap-sheet">
        <Receipt trip={trip} w={data} />

        {data.entries === 0 ? (
          <div className="timeline-empty">Log a few spends and your wrap-up fills in here.</div>
        ) : (
          <>
            <div className="kpis">
              <Kpi k="Days" v={data.status === 'ongoing' ? `${data.daysShown} of ${data.tripDays}` : String(data.tripDays)} />
              <Kpi k="Per day" v={data.daysShown ? formatINR(data.perDay) : '—'} />
              <Kpi k="Biggest day" v={data.biggestDay ? formatINR(data.biggestDay.amount) : '—'} sub={data.biggestDay ? formatShort(data.biggestDay.date) : undefined} />
              <Kpi k="Entries" v={String(data.entries)} sub={data.sharedBills ? `${data.sharedBills} shared` : undefined} />
            </div>

            <Section title="Where it went" note="Tap a category to see its spends">
              <RankedBars
                rows={data.categories.map((c) => {
                  const cat = categories.get(c.id);
                  return {
                    key: c.id,
                    label: cat.label,
                    value: c.amount,
                    share: c.share,
                    details: c.items.map(detailOf),
                    groups: c.groups.map((g) => {
                      const t = categories.getSubtype(g.subtypeId);
                      return {
                        key: g.subtypeId ?? '',
                        label: t?.label ?? (g.subtypeId ? 'Deleted type' : 'No type'),
                        icon: t ? <CategoryIcon icon={t.icon} size={14} /> : undefined,
                        value: g.amount,
                        items: g.items.map(detailOf),
                      };
                    }),
                    icon: (
                      <span className="mini-cat" style={{ '--c': cat.color } as React.CSSProperties}>
                        <CategoryIcon icon={cat.icon} size={15} />
                      </span>
                    ),
                  };
                })}
              />
            </Section>

            <Section title="Before, during and after">
              <PhaseBar totals={data.byPhase} />
            </Section>

            {data.days.length > 0 && (
              <Section title="Day by day" note={data.quietDays > 0 ? `${data.quietDays} no-spend day${data.quietDays === 1 ? '' : 's'}` : undefined}>
                <DayColumns days={data.days} average={data.perDay} />
              </Section>
            )}

            {data.startingTotal === 0 && paidWith.length > 0 && (
              <Section title="How you paid" note={data.sharedBills > 0 ? 'Full bills, before splits' : undefined}>
                <ul className="meter-list">
                  {paidWith.map((wl) => (
                    <li key={wl.id}>
                      <span className="ml-name">
                        <WalletIcon kind={wl.kind} size={16} />
                        {wl.name}
                      </span>
                      <span className="ml-fig">
                        <b>{formatINR(wl.spent)}</b>
                        <small>{Math.round((wl.spent / paidTotal) * 100)}%</small>
                      </span>
                      <Meter value={wl.spent} max={paidTotal} label={`Paid with ${wl.name}`} />
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {data.startingTotal > 0 && data.wallets.length > 0 && (
              <Section title="Wallets">
                <ul className="meter-list">
                  {data.wallets.map((wl) => (
                    <li key={wl.id}>
                      <span className="ml-name">
                        <WalletIcon kind={wl.kind} size={16} />
                        {wl.name}
                      </span>
                      <span className="ml-fig">
                        <b className={wl.starting > 0 && wl.left < 0 ? 'neg' : ''}>{formatINR(wl.starting > 0 ? wl.left : wl.spent)}</b>
                        <small>{wl.starting > 0 ? `left of ${formatINR(wl.starting)}` : 'paid out'}</small>
                      </span>
                      {wl.starting > 0 && <Meter value={wl.starting - wl.left} max={wl.starting} label={`${wl.name} used`} />}
                    </li>
                  ))}
                </ul>
                <div className="receipt-lines" style={{ marginTop: 12 }}>
                  <Line k="Carried at the start" v={formatINR(data.startingTotal)} />
                  <Line k="In your wallets now" v={formatINR(data.walletsLeft)} />
                  {(data.owedToYou > 0 || data.youOwe > 0) && <Line k="Once everyone settles" v={formatINR(data.walletsAfterSettling)} strong />}
                </div>
              </Section>
            )}

            {data.top.length > 0 && (
              <Section title="Top spends">
                <ol className="top-list">
                  {data.top.map((e, i) => {
                    const cat = categories.get(e.category);
                    return (
                      <motion.li
                        key={e.id}
                        initial={{ opacity: 0, x: -12 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.06 }}
                      >
                        <span className="rank">{i + 1}</span>
                        <span className="mini-cat" style={{ '--c': cat.color } as React.CSSProperties}>
                          <CategoryIcon icon={cat.icon} size={15} />
                        </span>
                        <span className="top-main">
                          <b>{e.note || cat.label}</b>
                          <small>
                            {cat.label} · {formatShort(e.date)}
                          </small>
                        </span>
                        <span className="top-amt">{formatINR(e.amount)}</span>
                      </motion.li>
                    );
                  })}
                </ol>
              </Section>
            )}

            {data.buddies.length > 0 && (
              <Section title="With your buddies">
                <ul className="buddy-sum">
                  {data.buddies.map((b) => {
                    const name = personName(trip, b.personId);
                    return (
                      <li key={b.personId}>
                        <span className="avatar">{initials(name)}</span>
                        <span className="top-main">
                          <b>{name}</b>
                          <small>
                            {b.youCovered > 0 && `You covered ${formatINR(b.youCovered)}`}
                            {b.youCovered > 0 && b.theyCovered > 0 && ' · '}
                            {b.theyCovered > 0 && `${name} covered ${formatINR(b.theyCovered)}`}
                          </small>
                        </span>
                        <span className={`buddy-state ${b.openNet > 0 ? 'in' : b.openNet < 0 ? 'out' : ''}`}>
                          {b.openNet > 0 ? `owes you ${formatINR(b.openNet)}` : b.openNet < 0 ? `you owe ${formatINR(-b.openNet)}` : 'all square'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}

            <div className="wrap-footer">
              <span>ExpenseExpress</span>
              <span>
                {placeCode(trip.from || 'Home')} — {placeCode(trip.to)} · {formatRange(trip.startDate, trip.endDate)}
              </span>
            </div>
          </>
        )}
      </div>

      {data.entries > 0 && <ShareBlock key={trip.id} name={trip.name} target={sheetRef} />}
    </div>
  );
}

function Receipt({ trip, w }: { trip: Trip; w: WrapupData }) {
  const done = w.status === 'completed';
  const hasBudget = w.saved !== null;
  const over = hasBudget && w.saved! < 0;
  const label = !hasBudget ? (done ? 'You spent' : 'Spent so far') : over ? 'Over budget by' : done ? 'You saved' : 'Left in budget';
  const hero = !hasBudget ? w.spent : Math.abs(w.saved!);

  return (
    <motion.div
      className="receipt"
      initial={{ y: 0 }}
      animate={done ? { y: [0, 0, 5, 0] } : undefined}
      transition={{ duration: 0.5, times: [0, 0.55, 0.7, 1], delay: 0.35 }}
    >
      <div className="receipt-head">
        <div>
          <div className="receipt-title">{trip.name}</div>
          <div className="receipt-sub">
            {placeCode(trip.from || 'Home')} — {placeCode(trip.to)} · {formatRange(trip.startDate, trip.endDate)}
          </div>
        </div>
      </div>

      {done ? (
        <motion.div
          className="passport-stamp"
          initial={{ scale: 2.6, opacity: 0, rotate: -28 }}
          animate={{ scale: 1, opacity: 0.92, rotate: -9 }}
          transition={{ type: 'spring', stiffness: 520, damping: 22, delay: 0.25 }}
          aria-label="Trip complete"
        >
          <span className="ps-top">{placeCode(trip.to)}</span>
          <span className="ps-main">Trip complete</span>
          <span className="ps-date">{formatDay(trip.endDate)}</span>
        </motion.div>
      ) : (
        <span className={`stamp ${w.status}`} style={{ position: 'absolute', top: 16, right: 16 }}>
          {w.status === 'upcoming' ? 'Not started' : 'So far'}
        </span>
      )}

      <div className="wrap-hero-label">{label}</div>
      <AnimatedAmount value={hero} className={`wrap-hero ${over ? 'over' : hasBudget ? 'good' : ''}`} />

      {hasBudget && (
        <>
          <Meter value={w.spent} max={w.budget} label="Budget used" />
          <div className="meter-legend">
            <span>{Math.round((w.spent / w.budget) * 100)}% of budget used</span>
          </div>
        </>
      )}

      <div className="receipt-lines">
        {hasBudget && <Line k="Budget" v={formatINR(w.budget)} />}
        {hasBudget && <Line k="Spent" v={formatINR(w.spent)} />}
        {w.youOwe > 0 && <Line k="Still to pay buddies" v={formatINR(w.youOwe)} />}
        {w.owedToYou > 0 && <Line k="Still owed to you" v={formatINR(w.owedToYou)} />}
        {hasBudget && w.youOwe > 0 && (
          <Line k={w.savedAfterSettling! < 0 ? 'Over once you settle' : done ? 'Saved once you settle' : 'Left once you settle'} v={formatINR(Math.abs(w.savedAfterSettling!))} strong />
        )}
      </div>
    </motion.div>
  );
}

