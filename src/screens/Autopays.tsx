import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { db, type Recurring } from '../db';
import { formatShort, ordinal, todayISO } from '../lib/dates';
import { formatINR } from '../lib/money';
import { dueBetween } from '../lib/recurring';
import { useCategories } from '../lib/useCategories';
import AutopaySheet from '../components/AutopaySheet';
import Toast from '../components/Toast';
import { useToast } from '../components/useToast';
import { BackIcon, CategoryIcon, PlusIcon } from '../components/icons';
import { PageLoading } from '../components/LoadingCoin';

export default function Autopays() {
  const navigate = useNavigate();
  const rules = useLiveQuery(() => db.recurring.where('kind').equals('out').sortBy('dayOfMonth'), []);
  const recent = useLiveQuery(async () => (await db.expenses.where('recurringId').above('').toArray()).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6), []);
  const categories = useCategories();
  const [sheet, setSheet] = useState<{ rule?: Recurring } | null>(null);
  const { toast, show, hide } = useToast();
  const today = todayISO();

  if (!rules || !recent) return <PageLoading />;

  const active = rules.filter((r) => !r.paused && dueBetween(r, today, '9999-12-31').length > 0);
  const monthly = active.reduce((s, r) => s + r.amount, 0);
  const nextUp = active
    .map((r) => ({ r, date: dueBetween(r, today, '9999-12-31')[0] }))
    .sort((a, b) => (a.date < b.date ? -1 : 1))[0];

  return (
    <div className="app">
      <div className="topbar">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <BackIcon size={22} />
        </button>
        <h1>Autopays</h1>
      </div>

      <motion.div className="owe-card autopay-summary" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="owe-half">
          <span className="k">Every month</span>
          <b className="num">{formatINR(monthly)}</b>
          <small>
            {active.length} autopay{active.length === 1 ? '' : 's'}
          </small>
        </div>
        <div className="owe-half">
          <span className="k">Next</span>
          <b className="next-name">{nextUp ? nextUp.r.label : '—'}</b>
          <small>{nextUp ? `${formatINR(nextUp.r.amount)} on ${formatShort(nextUp.date)}` : 'Nothing scheduled'}</small>
        </div>
      </motion.div>
      <p className="hint center" style={{ margin: '10px 8px 0' }}>
        Each one is logged as a spend on its day, even if the app is closed, as soon as you next open it.
      </p>

      <div className="section-label">Your autopays</div>
      {rules.length === 0 ? (
        <div className="timeline-empty small">None yet. Add rent, subscriptions, a phone recharge, an EMI…</div>
      ) : (
        <div className="ledger">
          {rules.map((r) => {
            const cat = categories.get(r.category ?? 'misc');
            const type = categories.getSubtype(r.subtypeId);
            const next = dueBetween(r, today, '9999-12-31')[0];
            const skipping = r.lastRunDate && r.lastRunDate > today;
            return (
              <button key={r.id} className={`entry ${r.paused ? 'muted-row' : ''}`} onClick={() => setSheet({ rule: r })}>
                <span className="entry-icon" style={{ '--c': cat.color } as React.CSSProperties}>
                  <CategoryIcon icon={type?.icon ?? cat.icon} size={20} />
                </span>
                <span className="entry-main">
                  <span className="entry-title" style={{ display: 'block' }}>
                    {r.label}
                  </span>
                  <span className="entry-sub">
                    {r.paused
                      ? 'Paused'
                      : next
                        ? `On the ${ordinal(r.dayOfMonth)} · next ${formatShort(next)}${skipping ? ' (skipping one)' : ''}`
                        : 'Ended'}
                  </span>
                </span>
                <span className="entry-amt num">{formatINR(r.amount)}</span>
              </button>
            );
          })}
        </div>
      )}

      <button type="button" className="btn gold block" style={{ marginTop: 16 }} onClick={() => setSheet({})}>
        <PlusIcon size={20} /> Add an autopay
      </button>

      {recent.length > 0 && (
        <>
          <div className="section-label">Recently paid</div>
          <div className="ledger">
            {recent.map((e) => (
              <div key={e.id} className="pay-row">
                <span>
                  <b className="num">{formatINR(e.amount)}</b>
                  <small>
                    {e.note} · {formatShort(e.date)}
                  </small>
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <Toast toast={toast} onHide={hide} />
      <AnimatePresence>
        {sheet && (
          <AutopaySheet
            key={sheet.rule?.id ?? 'new'}
            rule={sheet.rule}
            onClose={() => setSheet(null)}
            onDone={(m, undo) => {
              setSheet(null);
              show(m, undo);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
