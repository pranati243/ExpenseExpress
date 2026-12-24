import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { Navigate } from 'react-router';
import { db } from '../db';
import { addPersonTo, everydayGroup } from '../lib/group';
import { initials } from '../lib/people';
import { useProfile } from '../lib/useProfile';
import AddBuddy from '../components/AddBuddy';
import LedgerView from '../components/LedgerView';
import PageHead from '../components/PageHead';
import { CloseIcon, PlusIcon } from '../components/icons';
import { PageLoading } from '../components/LoadingCoin';

/** IOUs with friends outside trips: lunch money, a movie ticket you covered, a bill you split. */
export default function Friends() {
  const profile = useProfile();
  const friends = useLiveQuery(() => db.friends.orderBy('createdAt').toArray(), []);
  const ious = useLiveQuery(() => db.ious.filter((i) => !i.tripId).toArray(), []);
  // Who's referenced by an IOU or a split bill, so they can't be removed by accident.
  const inUse = useLiveQuery(async () => {
    const ids = new Set<string>();
    await db.ious.filter((i) => !i.tripId).each((i) => ids.add(i.personId));
    await db.expenses.filter((e) => !e.tripId && Boolean(e.split)).each((e) => e.split!.shares.concat(e.split!.payers).forEach((p) => ids.add(p.who)));
    return ids;
  }, []);
  const tripNames = useLiveQuery(async () => (await db.trips.toArray()).flatMap((t) => t.people.map((p) => p.name)), []);
  const [managing, setManaging] = useState(false);

  const group = useMemo(() => everydayGroup(friends ?? [], Boolean(profile?.cash)), [friends, profile?.cash]);

  if (profile === null) return <Navigate to="/welcome" replace />;
  if (!friends || !ious || !inUse || !tripNames) return <PageLoading />;

  const known = new Set(friends.map((f) => f.name.trim().toLowerCase()));
  const suggestions = [...new Set(tripNames.map((n) => n.trim()))].filter((n) => n && !known.has(n.toLowerCase())).slice(0, 8);

  const header = (
      <PageHead title="Friends" sticker="chai">Who owes you and who you owe, outside trips. Split an everyday bill from the coin button on Home, or add an IOU here.</PageHead>
  );

  const people = (
      <section className="friends-card">
        <div className="friends-head">
          <span className="field-label">Your friends</span>
          <button type="button" className="link-btn" onClick={() => setManaging((m) => !m)}>
            {managing ? 'Done' : friends.length ? 'Edit' : ''}
          </button>
        </div>
        {friends.length > 0 && (
          <div className="chips">
            {friends.map((f) => (
              <span className="chip buddy" key={f.id}>
                <span className="avatar">{initials(f.name)}</span>
                {f.name}
                {managing && !inUse.has(f.id) && (
                  <button type="button" onClick={() => db.friends.delete(f.id)} aria-label={`Remove ${f.name}`}>
                    <CloseIcon size={14} />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
        <AddBuddy compact existing={friends} onAdd={(name) => addPersonTo(group, name)} />
        {suggestions.length > 0 && (
          <div className="suggest">
            <span>From your trips:</span>
            {suggestions.map((n) => (
              <button key={n} type="button" className="chip add-chip" onClick={() => addPersonTo(group, n)}>
                <PlusIcon size={14} /> {n}
              </button>
            ))}
          </div>
        )}
      </section>
  );

  return <LedgerView trip={group} ious={ious} header={header} people={people} buddiesLabel="Balances" withTabs />;
}
