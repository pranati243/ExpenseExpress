import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router';
import type { Trip } from '../db';
import { BackIcon, PencilIcon } from './icons';

/** Top bar plus the Logbook / Ledger / Wrap-up switch shared by the trip screens. */
export default function TripHeader({ trip, active, openCount }: { trip: Trip; active: 'logbook' | 'ledger' | 'wrapup'; openCount: number }) {
  const navigate = useNavigate();
  const tabs = [
    { id: 'logbook', label: 'Logbook', to: `/trip/${trip.id}` },
    { id: 'ledger', label: 'Ledger', to: `/trip/${trip.id}/ledger` },
    { id: 'wrapup', label: 'Wrap-up', to: `/trip/${trip.id}/wrapup` },
  ] as const;

  return (
    <>
      <div className="topbar">
        <button className="icon-btn" onClick={() => navigate('/trips')} aria-label="All trips">
          <BackIcon size={22} />
        </button>
        <h1>{trip.name}</h1>
        <Link className="icon-btn" to={`/trip/${trip.id}/edit`} aria-label="Edit trip">
          <PencilIcon size={19} />
        </Link>
      </div>
      <nav className="tabs trip-tabs" aria-label="Trip sections">
        {tabs.map((t) => (
          <Link key={t.id} to={t.to} replace className="tab" aria-current={active === t.id ? 'page' : undefined} aria-selected={active === t.id}>
            {active === t.id && <motion.span layoutId="trip-tab-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            {t.label}
            {t.id === 'ledger' && openCount > 0 && <span className="tab-badge">{openCount}</span>}
          </Link>
        ))}
      </nav>
    </>
  );
}
