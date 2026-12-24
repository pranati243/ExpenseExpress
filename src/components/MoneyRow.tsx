import type { Trip } from '../db';
import type { MoneyItem } from '../lib/moneyItems';
import type { Category, Subtype } from '../lib/categories';
import { incomeSource } from '../lib/income';
import { formatINR } from '../lib/money';
import { CategoryIcon, TravelIcon } from './icons';


const METHOD_LABEL = { cash: 'Cash', upi: 'UPI', card: 'Card' } as const;

/** One line in Home's recent list or a calendar day: a spend, money in, or a trip spend. */
export default function MoneyRow({
  item,
  cat,
  type,
  trip,
  onOpen,
}: {
  item: MoneyItem;
  cat?: Category;
  type?: Subtype;
  trip?: Trip;
  onOpen: () => void;
}) {
  if (item.type === 'in') {
    const src = incomeSource(item.i.source);
    const adj = item.i.adjustment;
    return (
      <button className="entry" onClick={onOpen}>
        <span className="entry-icon in-icon">
          <CategoryIcon icon={src.icon} size={20} />
        </span>
        <span className="entry-main">
          <span className="entry-title" style={{ display: 'block' }}>
            {item.i.note || src.label}
          </span>
          <span className="entry-sub">
            {item.i.transfer ? 'Total stays the same' : item.i.note ? src.label : 'Money in'}
            {item.i.pocket === 'cash' ? ' · Cash' : ''}
            {item.i.recurringId ? ' · monthly' : ''}
          </span>
        </span>
        <span className={`entry-amt num ${adj ? '' : 'plus'}`}>
          {item.i.amount >= 0 && !item.i.transfer ? '+' : ''}
          {formatINR(item.i.amount)}
        </span>
      </button>
    );
  }

  const e = item.e;
  const c = cat!;
  const bits = [e.note ? (type ? `${c.label} · ${type.label}` : c.label) : type ? c.label : null, e.method ? METHOD_LABEL[e.method] : null, e.recurringId ? 'autopay' : null].filter(Boolean);
  return (
    <button className="entry" onClick={onOpen}>
      <span className="entry-icon" style={{ '--c': c.color } as React.CSSProperties}>
        <CategoryIcon icon={type?.icon ?? c.icon} size={20} />
      </span>
      <span className="entry-main">
        <span className="entry-title" style={{ display: 'block' }}>
          {e.note || type?.label || c.label}
        </span>
        <span className="entry-sub">{bits.join(' · ')}</span>
        {e.fromJarId && <span className="entry-tag jar-tag">From your savings</span>}
        {e.split && !trip && <span className="entry-tag">{e.paid && !e.split.shares.some((s) => s.who === 'me') ? `You paid ${formatINR(e.paid)} for others` : `Split · bill ${formatINR(e.split.total)}`}</span>}
        {e.iouId && !trip && <span className="entry-tag">{e.letGo ? 'Let go' : 'Paid back'}</span>}
        {trip && (
          <span className="entry-tag trip-tag">
            <TravelIcon mode={trip.mode} size={12} /> {trip.name}
          </span>
        )}
      </span>
      <span className="entry-amt num">{formatINR(e.amount)}</span>
    </button>
  );
}
