import { motion } from 'motion/react';
import { Link } from 'react-router';
import { formatINR } from '../lib/money';
import type { SafeToSpend } from '../lib/monthly';

/** This month's limit: how much is gone, what autopays are still coming, and what's safe to spend. */
export default function LimitCard({ s, onSetLimit }: { s: SafeToSpend | null; onSetLimit: () => void }) {
  if (!s) {
    return (
      <button type="button" className="limit-card empty" onClick={onSetLimit}>
        <b>Set a monthly limit</b>
        <span>e.g. ₹10,000 comes in, spend at most ₹6,000, save the rest. You'll see what's safe to spend each day.</span>
      </button>
    );
  }

  const usedPct = Math.min(100, (s.spent / s.limit) * 100);
  const upcomingPct = Math.min(100 - usedPct, (s.upcoming / s.limit) * 100);
  const over = s.safe < 0;
  const tone = over ? 'over' : s.spent / s.limit >= 0.8 ? 'warn' : '';

  return (
    <section className={`limit-card ${tone}`}>
      <div className="limit-head">
        <span>Monthly limit</span>
        <Link to="/month">Month wrap-up</Link>
      </div>
      <div className="limit-safe">
        <span>{over ? 'Over your limit by' : 'Safe to spend'}</span>
        <b className="num">{formatINR(Math.abs(s.safe))}</b>
        {!over && s.perDay > 0 && (
          <small>
            about {formatINR(s.perDay)} a day for {s.daysLeft} day{s.daysLeft === 1 ? '' : 's'}
          </small>
        )}
      </div>
      <div className="limit-bar" role="meter" aria-valuemin={0} aria-valuemax={s.limit} aria-valuenow={s.spent} aria-label="Spent of monthly limit">
        <motion.span className="used" initial={{ width: 0 }} animate={{ width: `${usedPct}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
        {upcomingPct > 0 && <span className="upcoming" style={{ width: `${upcomingPct}%` }} />}
      </div>
      <div className="limit-legend">
        <span>
          <i className="sw used" /> Spent {formatINR(s.spent)}
        </span>
        {s.upcoming > 0 && (
          <span>
            <i className="sw upcoming" /> Autopays to come {formatINR(s.upcoming)}
          </span>
        )}
        <span className="of">of {formatINR(s.limit)}</span>
      </div>
    </section>
  );
}
