import { useLiveQuery } from 'dexie-react-hooks';
import { Navigate, useParams } from 'react-router';
import { db } from '../db';
import { isSettled } from '../lib/ledger';
import LedgerView from '../components/LedgerView';
import TripHeader from '../components/TripHeader';
import { PageLoading } from '../components/LoadingCoin';

/** A trip's IOUs. */
export default function Ledger() {
  const { id = '' } = useParams();
  const trip = useLiveQuery(async () => (await db.trips.get(id)) ?? null, [id]);
  const ious = useLiveQuery(() => db.ious.where('tripId').equals(id).toArray(), [id]);

  if (trip === null) return <Navigate to="/trips" replace />;
  if (!trip || !ious) return <PageLoading />;
  const openCount = ious.filter((i) => !isSettled(i)).length;
  return <LedgerView trip={trip} ious={ious} header={<TripHeader trip={trip} active="ledger" openCount={openCount} />} />;
}
