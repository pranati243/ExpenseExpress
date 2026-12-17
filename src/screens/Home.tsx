import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { db, type Trip } from '../db';
import { tripStatus, type TripStatus } from '../lib/calc';
import { formatRange } from '../lib/dates';
import { formatINR } from '../lib/money';
import RouteLine from '../components/RouteLine';
import { Coin, PlusIcon } from '../components/icons';
import EmptySuitcase from '../components/EmptySuitcase';
import BackupSheet from '../components/BackupSheet';
import CategoriesSheet from '../components/CategoriesSheet';
import Toast from '../components/Toast';
import { useToast } from '../components/useToast';
import { lastBackupAt } from '../lib/prefs';

const STATUS_LABEL: Record<TripStatus, string> = {
  upcoming: 'Upcoming',
  ongoing: 'On trip',
  completed: 'Completed',
};

const STATUS_ORDER: Record<TripStatus, number> = { ongoing: 0, upcoming: 1, completed: 2 };

export default function Home() {
  const trips = useLiveQuery(() => db.trips.toArray(), []);
  const [backupOpen, setBackupOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const { toast, show, hide } = useToast();
  const totals = useLiveQuery(async () => {
    const map = new Map<string, number>();
    await db.expenses.each((e) => map.set(e.tripId, (map.get(e.tripId) ?? 0) + e.amount));
    return map;
  }, []);

  const sorted = (trips ?? []).slice().sort((a, b) => {
    const s = STATUS_ORDER[tripStatus(a)] - STATUS_ORDER[tripStatus(b)];
    if (s !== 0) return s;
    // Completed: most recent first. Others: soonest first.
    return tripStatus(a) === 'completed' ? (a.startDate < b.startDate ? 1 : -1) : a.startDate < b.startDate ? -1 : 1;
  });

  return (
    <div className="app">
      <header className="brand">
        <motion.div
          initial={{ rotateY: 0 }}
          animate={{ rotateY: 360 }}
          transition={{ duration: 1.2, ease: 'easeInOut', delay: 0.2 }}
        >
          <Coin size={52} />
        </motion.div>
        <div>
          <div className="brand-title">
            Expense<em>Express</em>
          </div>
          <div className="brand-sub">Every rupee, every stop.</div>
        </div>
      </header>

      {trips === undefined ? null : trips.length === 0 ? (
        <motion.div className="empty" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <EmptySuitcase />
          <h2>No trips packed yet</h2>
          <p>Set up a trip with your budget and the money you're carrying, then log every spend along the way.</p>
          <Link to="/trip/new" className="btn gold">
            <PlusIcon size={20} /> Plan a trip
          </Link>
        </motion.div>
      ) : (
        <>
          <div className="section-label">Your boarding passes</div>
          {sorted.map((t, i) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, type: 'spring', stiffness: 260, damping: 24 }}
            >
              <TripCard trip={t} spent={totals?.get(t.id) ?? 0} />
            </motion.div>
          ))}
          <div className="spacer" />
          <Link to="/trip/new" className="btn ghost block">
            <PlusIcon size={20} /> New trip
          </Link>
        </>
      )}

      {/* Tucked away on purpose: only needed when moving data between laptop and phone. */}
      <footer className="home-footer">
        <button type="button" className="quiet-link" onClick={() => setCategoriesOpen(true)}>
          Categories
        </button>
        <span className="quiet-dot" aria-hidden="true">·</span>
        <button type="button" className="quiet-link" onClick={() => setBackupOpen(true)}>
          Backup &amp; move data
        </button>
        {trips && trips.length > 0 && !backupOpen && <BackupAge />}
      </footer>

      <Toast toast={toast} onHide={hide} />
      <AnimatePresence>
        {categoriesOpen && <CategoriesSheet onClose={() => setCategoriesOpen(false)} />}
        {backupOpen && (
          <BackupSheet
            onClose={() => setBackupOpen(false)}
            onImported={(m) => {
              setBackupOpen(false);
              show(m);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function TripCard({ trip, spent }: { trip: Trip; spent: number }) {
  const status = tripStatus(trip);
  return (
    <Link to={`/trip/${trip.id}`} className="pass">
      <div className="pass-main">
        <div className="pass-name">{trip.name}</div>
        <RouteLine from={trip.from} to={trip.to} mode={trip.mode} />
        <div className="pass-meta">{formatRange(trip.startDate, trip.endDate)}</div>
      </div>
      <div className="pass-stub">
        <span className={`stamp ${status}`}>{STATUS_LABEL[status]}</span>
        <div>
          <div className="stub-label">Spent</div>
          <div className="stub-amount num">{formatINR(spent)}</div>
          {trip.budget > 0 && <div className="stub-of">of {formatINR(trip.budget)}</div>}
        </div>
        <div style={{ height: 16 }} />
      </div>
    </Link>
  );
}

/** A quiet line under the links: phones can lose web-app data, so it helps to know how old your last backup is. */
function BackupAge() {
  // Worked out once per showing; it remounts each time the backup sheet closes.
  const [text] = useState(() => {
    const at = lastBackupAt();
    if (!at) return 'Never backed up';
    const days = Math.floor((Date.now() - at) / 86_400_000);
    return days === 0 ? 'Backed up today' : days === 1 ? 'Last backup yesterday' : `Last backup ${days} days ago`;
  });
  return <div className="backup-age">{text}</div>;
}
