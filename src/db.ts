import Dexie, { type EntityTable } from 'dexie';
import type { CategoryId } from './lib/categories';

export type WalletKind = 'cash' | 'card' | 'upi' | 'other';

export interface Wallet {
  id: string;
  name: string;
  kind: WalletKind;
  /** Money you started the trip with in this wallet, in paise. */
  starting: number;
}

export interface Person {
  id: string;
  name: string;
}

export interface Trip {
  id: string;
  name: string;
  from: string;
  to: string;
  startDate: string;
  endDate: string;
  /** Planned spend in paise. 0 means no budget set. */
  budget: number;
  wallets: Wallet[];
  /** Travel companions; used by splits and IOUs in Phase 2. */
  people: Person[];
  createdAt: number;
}

export type Phase = 'pre' | 'during' | 'post';

export interface Expense {
  id: string;
  tripId: string;
  /** Your own spend in paise. */
  amount: number;
  category: CategoryId;
  date: string;
  /** Set only when you override the phase worked out from the date. */
  phaseOverride?: Phase;
  note: string;
  walletId?: string;
  createdAt: number;
}

export const db = new Dexie('ExpenseExpress') as Dexie & {
  trips: EntityTable<Trip, 'id'>;
  expenses: EntityTable<Expense, 'id'>;
};

db.version(1).stores({
  trips: 'id, createdAt',
  expenses: 'id, tripId, date, [tripId+date]',
});

/** crypto.randomUUID needs a secure context, which a phone on the laptop's LAN address is not. */
export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto && window.isSecureContext) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export async function deleteTrip(tripId: string): Promise<void> {
  await db.transaction('rw', db.trips, db.expenses, async () => {
    await db.expenses.where('tripId').equals(tripId).delete();
    await db.trips.delete(tripId);
  });
}

/** Ask the browser not to evict our data under storage pressure. Best effort. */
export function requestPersistentStorage(): void {
  navigator.storage?.persist?.().catch(() => {});
}
