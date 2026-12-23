import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { useMemo, useRef } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { db, type Expense } from '../db';
import { formatShort, todayISO } from '../lib/dates';
import { incomeSource } from '../lib/income';
import { formatINR } from '../lib/money';
import { monthWrap, type MonthWrap } from '../lib/monthly';
import { formatPeriod, periodOf, shiftPeriod } from '../lib/periods';
import { useCategories } from '../lib/useCategories';
import { useMoney } from '../lib/useMoney';
import SplitSavings from '../components/SplitSavings';
import Toast from '../components/Toast';
import { useToast } from '../components/useToast';
import AnimatedAmount from '../components/AnimatedAmount';
import { DayColumns, Meter, RankedBars } from '../components/charts';
import CoinShower from '../components/CoinShower';
import { BackIcon, CategoryIcon, TravelIcon } from '../components/icons';
import { Kpi, Line, Section, ShareBlock } from '../components/WrapParts';
import { PageLoading } from '../components/LoadingCoin';

/** The wrap-up for one pay-month: what came in, where it went, and how you did against your limit. */
export default function Month() {
  const { start } = useParams();
  const navigate = useNavigate();
  const money = useMoney();
  const profile = money.profile;
  const expenses = money.ready ? money.expenses : undefined;
  const incomes = money.ready ? money.incomes : undefined;
  const { toast, show, hide } = useToast();
  const trips = useLiveQuery(() => db.trips.toArray(), []);
  const categories = useCategories();
  const sheetRef = useRef<HTMLDivElement>(null);
  const today = todayISO();

  const w = useMemo(() => {
    if (!profile || !expenses || !incomes) return null;
    return monthWrap(periodOf(start ?? today, profile.payday), profile, expenses, incomes, today);
  }, [profile, expenses, incomes, start, today]);

  if (profile === null) return <Navigate to="/welcome" replace />;
  if (!profile || !w || !trips) return <PageLoading />;

  const prev = shiftPeriod(w.period, profile.payday, -1);
  const next = shiftPeriod(w.period, profile.payday, 1);
  const detailOf = (e: Expense) => {
    const t = categories.getSubtype(e.subtypeId);
    return {
      key: e.id,
      title: e.note || t?.label || categories.get(e.category).label,
      sub: `${formatShort(e.date)}${e.recurringId ? ' · autopay' : ''}`,
      value: e.amount,
    };
  };
  const celebrate = w.done && w.saved > 0 && (w.limitLeft === null || w.limitLeft >= 0);

  return (
    <div className="app">
      <div className="cal-head">
        <button className="icon-btn" onClick={() => navigate(`/month/${prev.start}`, { replace: true })} aria-label="Previous month">
          <BackIcon size={20} />
        </button>
        <h1>{formatPeriod(w.period)}</h1>
        <button
          className="icon-btn flip"
          onClick={() => navigate(`/month/${next.start}`, { replace: true })}
          aria-label="Next month"
          disabled={next.start > today}
          style={{ opacity: next.start > today ? 0.35 : 1 }}
        >
          <BackIcon size={20} />
        </button>
      </div>
      <button type="button" className="link-btn" style={{ marginBottom: 10 }} onClick={() => navigate('/')}>
        Back to Home
      </button>

      {celebrate && <CoinShower key={'coins-' + w.period.start} />}

      <div ref={sheetRef} className="wrap-sheet">
        <MonthReceipt w={w} name={profile.name} />

        {w.entries === 0 ? (
          <div className="timeline-empty">Nothing was logged in this month.</div>
        ) : (
          <>
            <div className="kpis">
              <Kpi k="Per day" v={w.days.length ? formatINR(w.perDay) : '—'} sub="everyday spending" />
              <Kpi k="Biggest day" v={w.biggestDay ? formatINR(w.biggestDay.amount) : '—'} sub={w.biggestDay ? formatShort(w.biggestDay.date) : undefined} />
              <Kpi k="Autopays" v={formatINR(w.autopaysPaid)} sub="paid automatically" />
              <Kpi k="Vs last month" v={vsLast(w)} sub={`last: ${formatINR(w.prevSpent)}`} />
            </div>

            {w.categories.length > 0 && (
              <Section title="Where it went" note="Tap a category to see its spends">
                <RankedBars
                  rows={w.categories.map((c) => {
                    const cat = categories.get(c.id);
                    return {
                      key: c.id,
                      label: cat.label,
                      value: c.amount,
                      share: c.share,
                      icon: (
                        <span className="mini-cat" style={{ '--c': cat.color } as React.CSSProperties}>
                          <CategoryIcon icon={cat.icon} size={15} />
                        </span>
                      ),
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
                    };
                  })}
                />
              </Section>
            )}

            {w.days.some((d) => d.amount > 0) && (
              <Section title="Day by day" note={`${w.days.filter((d) => d.amount === 0).length} no-spend days`}>
                <DayColumns days={w.days} average={w.perDay} />
              </Section>
            )}

            {w.incomeBySource.length > 0 && (
              <Section title="What came in">
                <ul className="top-list">
                  {w.incomeBySource.map((x) => {
                    const src = incomeSource(x.source);
                    return (
                      <li key={x.source}>
                        <span className="mini-cat in">
                          <CategoryIcon icon={src.icon} size={15} />
                        </span>
                        <span className="top-main">
                          <b>{src.label}</b>
                        </span>
                        <span className="top-amt plus">+{formatINR(x.amount)}</span>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}

            {w.tripTotals.length > 0 && (
              <Section title="Trips this month" note="Not counted in your limit">
                <ul className="top-list">
                  {w.tripTotals.map((t) => {
                    const trip = trips.find((x) => x.id === t.tripId);
                    return (
                      <li key={t.tripId}>
                        <span className="mini-cat trip">
                          <TravelIcon mode={trip?.mode} size={15} />
                        </span>
                        <span className="top-main">
                          <b>{trip ? <Link to={`/trip/${trip.id}`}>{trip.name}</Link> : 'A deleted trip'}</b>
                        </span>
                        <span className="top-amt">{formatINR(t.amount)}</span>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}

            {w.top.length > 0 && (
              <Section title="Top spends">
                <ol className="top-list">
                  {w.top.map((e, i) => {
                    const cat = categories.get(e.category);
                    const t = categories.getSubtype(e.subtypeId);
                    return (
                      <li key={e.id}>
                        <span className="rank">{i + 1}</span>
                        <span className="mini-cat" style={{ '--c': cat.color } as React.CSSProperties}>
                          <CategoryIcon icon={t?.icon ?? cat.icon} size={15} />
                        </span>
                        <span className="top-main">
                          <b>{e.note || t?.label || cat.label}</b>
                          <small>
                            {cat.label} · {formatShort(e.date)}
                          </small>
                        </span>
                        <span className="top-amt">{formatINR(e.amount)}</span>
                      </li>
                    );
                  })}
                </ol>
              </Section>
            )}

            <div className="wrap-footer">
              <span>ExpenseExpress</span>
              <span>
                {profile.name} · {formatPeriod(w.period)}
              </span>
            </div>
          </>
        )}
      </div>

      {money.ready && (
        <SplitSavings key={'split-' + w.period.start} w={w} jars={money.jars} balances={money.balances} moves={money.moves} free={money.free} onDone={show} />
      )}

      {w.entries > 0 && <ShareBlock key={'share-' + w.period.start} name={`${profile.name} ${formatPeriod(w.period)}`} target={sheetRef} />}
      <Toast toast={toast} onHide={hide} />
    </div>
  );
}

function vsLast(w: MonthWrap): string {
  if (!w.prevSpent) return '—';
  const diff = w.spent - w.prevSpent;
  const pct = Math.round((Math.abs(diff) / w.prevSpent) * 100);
  if (pct === 0) return 'Same';
  return `${pct}% ${diff > 0 ? 'more' : 'less'}`;
}

function MonthReceipt({ w, name }: { w: MonthWrap; name: string }) {
  const hasIncome = w.moneyIn > 0;
  const label = !hasIncome ? (w.done ? 'You spent' : 'Spent so far') : w.saved >= 0 ? (w.done ? 'You saved' : 'Saved so far') : 'More went out than came in, by';
  const hero = !hasIncome ? w.spent + w.trips : Math.abs(w.saved);
  const over = w.limitLeft !== null && w.limitLeft < 0;

  return (
    <motion.div className="receipt" animate={w.done ? { y: [0, 0, 5, 0] } : undefined} transition={{ duration: 0.5, times: [0, 0.55, 0.7, 1], delay: 0.35 }}>
      <div className="receipt-head">
        <div>
          <div className="receipt-title">{name}'s month</div>
          <div className="receipt-sub">{formatPeriod(w.period)}</div>
        </div>
      </div>

      {w.done && w.limit !== null ? (
        <motion.div
          className={`passport-stamp ${over ? '' : 'good'}`}
          initial={{ scale: 2.6, opacity: 0, rotate: -28 }}
          animate={{ scale: 1, opacity: 0.92, rotate: -9 }}
          transition={{ type: 'spring', stiffness: 520, damping: 22, delay: 0.25 }}
        >
          <span className="ps-top">{over ? 'Over' : 'Under'}</span>
          <span className="ps-main">{over ? 'Limit crossed' : 'Within limit'}</span>
          <span className="ps-date">{formatShort(w.period.end)}</span>
        </motion.div>
      ) : (
        <span className={`stamp ${w.done ? 'completed' : 'ongoing'}`} style={{ position: 'absolute', top: 16, right: 16 }}>
          {w.done ? 'Closed' : 'So far'}
        </span>
      )}

      <div className="wrap-hero-label">{label}</div>
      <AnimatedAmount value={hero} className={`wrap-hero ${hasIncome ? (w.saved >= 0 ? 'good' : 'over') : ''}`} />

      {w.limit !== null && (
        <>
          <Meter value={w.spent} max={w.limit} label="Limit used" />
          <div className="meter-legend">
            <span>
              {formatINR(w.spent)} of your {formatINR(w.limit)} limit
              {over ? `, ${formatINR(-w.limitLeft!)} over` : `, ${formatINR(w.limitLeft!)} under`}
            </span>
          </div>
        </>
      )}

      <div className="receipt-lines">
        <Line k="Came in" v={`+${formatINR(w.moneyIn)}`} />
        <Line k="Everyday spending" v={formatINR(w.spent)} />
        {w.trips > 0 && <Line k="Trips" v={formatINR(w.trips)} />}
        {w.fromJars > 0 && <Line k="Bought with jar savings" v={formatINR(w.fromJars)} />}
        {hasIncome && <Line k={w.saved >= 0 ? 'Saved' : 'Short by'} v={formatINR(Math.abs(w.saved))} strong />}
      </div>
    </motion.div>
  );
}
