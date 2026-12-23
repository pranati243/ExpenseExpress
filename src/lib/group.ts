// Everyday IOUs and splits reuse the trip ledger code by treating "everyday" as a trip-like
// group with no id, whose buddies are your friends list.

import { CASH_WALLET } from './balance';
import { db, newId, type Friend, type Person, type Trip } from '../db';

/** With cash tracked, paybacks can go into or come out of either pocket. */
export function everydayGroup(friends: Friend[], withCash = false): Trip {
  return {
    id: '',
    name: 'Everyday',
    from: '',
    to: '',
    startDate: '',
    endDate: '',
    budget: 0,
    wallets: withCash
      ? [
          { id: 'bank', name: 'Bank', kind: 'card', starting: 0 },
          { id: CASH_WALLET, name: 'Cash', kind: 'cash', starting: 0 },
        ]
      : [],
    people: friends.map((f) => ({ id: f.id, name: f.name })),
    createdAt: 0,
  };
}

/** Adds someone to a trip's buddies, or to your friends for everyday. */
export async function addPersonTo(group: Trip, name: string): Promise<Person> {
  const person = { id: newId(), name: name.trim() };
  if (group.id) await db.trips.update(group.id, { people: [...group.people, person] });
  else await db.friends.add({ ...person, createdAt: Date.now() });
  return person;
}
