import { formatShort } from '../lib/dates';

/** Explains what an unusual date does to your balance: still to come, or from before you set the app up. */
export default function BalanceDateNote({
  date,
  today,
  setupDate,
  inStart,
  onInStart,
}: {
  date: string;
  today: string;
  /** Leave out when the question doesn't apply. */
  setupDate?: string;
  inStart: boolean;
  onInStart: (v: boolean) => void;
}) {
  if (date > today) return <div className="hint">Your balance changes on {formatShort(date)}, not before.</div>;
  if (!setupDate || !date || date >= setupDate) return null;
  return (
    <label className="toggle-row">
      <span>
        <b>Already in my starting balance</b>
        <small>This is from before you set up the app on {formatShort(setupDate)}. Leave it on to keep your balance as it is.</small>
      </span>
      <input type="checkbox" className="switch" aria-label="Already in my starting balance" checked={inStart} onChange={(e) => onInStart(e.target.checked)} />
    </label>
  );
}
