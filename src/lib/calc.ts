import type { Expense, Iou, Phase, Trip } from '../db';
import { daysBetween, todayISO } from './dates';

export function phaseForDate(trip: Pick<Trip, 'startDate' | 'endDate'>, date: string): Phase {
  if (date < trip.startDate) return 'pre';
  if (date > trip.endDate) return 'post';
  return 'during';
}

export function phaseOf(trip: Trip, e: Expense): Phase {
  return e.phaseOverride ?? phaseForDate(trip, e.date);
}

export const PHASE_LABEL: Record<Phase, string> = {
  pre: 'Pre-trip',
  during: 'During',
  post: 'Post-trip',
};

/** Nothing planned up front: no budget and no starting money, so the trip just counts what's spent. */
export function isJustTracking(trip: Pick<Trip, 'budget' | 'wallets'>): boolean {
  return trip.budget === 0 && trip.wallets.every((w) => w.starting === 0);
}

export type TripStatus = 'upcoming' | 'ongoing' | 'completed';

export function tripStatus(trip: Trip, today = todayISO()): TripStatus {
  if (today < trip.startDate) return 'upcoming';
  if (today > trip.endDate) return 'completed';
  return 'ongoing';
}

export function tripLength(trip: Trip): number {
  return daysBetween(trip.startDate, trip.endDate) + 1;
}

export interface WalletStat {
  id: string;
  name: string;
  kind: string;
  starting: number;
  /** Money that went out of this wallet (your bills plus repayments). */
  spent: number;
  /** Money that came back in from buddies paying you back. */
  received: number;
  left: number;
}

export interface TripStats {
  spent: number;
  byPhase: Record<Phase, number>;
  /** Budget left; negative when over. Null when no budget. */
  budgetLeft: number | null;
  /** 0..n share of budget used, null when no budget. */
  budgetUsed: number | null;
  wallets: WalletStat[];
  startingTotal: number;
  /** Average per day over trip days elapsed so far (during-trip spend only). */
  perDay: number;
  dayNumber: number | null;
  /** Unpaid money you owe buddies. Becomes spending when you settle. */
  youOwe: number;
  /** Unpaid money buddies owe you. */
  owedToYou: number;
}

export function computeStats(trip: Trip, expenses: Expense[], ious: Iou[] = [], today = todayISO()): TripStats {
  const byPhase: Record<Phase, number> = { pre: 0, during: 0, post: 0 };
  const out = new Map<string, number>();
  const back = new Map<string, number>();
  let spent = 0;

  for (const e of expenses) {
    spent += e.amount;
    byPhase[phaseOf(trip, e)] += e.amount;
    // For a split, the wallet paid the whole bill, not just your share.
    const paid = e.paid ?? e.amount;
    if (e.walletId && paid) out.set(e.walletId, (out.get(e.walletId) ?? 0) + paid);
  }

  let youOwe = 0;
  let owedToYou = 0;
  for (const i of ious) {
    const paid = i.payments.reduce((s, p) => s + p.amount, 0);
    const left = Math.max(0, i.amount - paid);
    if (i.direction === 'iOwe') youOwe += left;
    else {
      owedToYou += left;
      for (const p of i.payments) if (p.walletId) back.set(p.walletId, (back.get(p.walletId) ?? 0) + p.amount);
    }
  }

  const wallets = trip.wallets.map((w) => {
    const ws = out.get(w.id) ?? 0;
    const wr = back.get(w.id) ?? 0;
    return { id: w.id, name: w.name, kind: w.kind, starting: w.starting, spent: ws, received: wr, left: w.starting - ws + wr };
  });

  const status = tripStatus(trip, today);
  const length = tripLength(trip);
  const elapsed = status === 'upcoming' ? 0 : status === 'completed' ? length : daysBetween(trip.startDate, today) + 1;

  return {
    spent,
    byPhase,
    budgetLeft: trip.budget > 0 ? trip.budget - spent : null,
    budgetUsed: trip.budget > 0 ? spent / trip.budget : null,
    wallets,
    startingTotal: trip.wallets.reduce((s, w) => s + w.starting, 0),
    perDay: elapsed > 0 ? Math.round(byPhase.during / elapsed) : 0,
    dayNumber: status === 'ongoing' ? elapsed : null,
    youOwe,
    owedToYou,
  };
}

export interface DayGroup {
  date: string;
  total: number;
  items: Expense[];
}

/** Newest day first; inside a day, newest entry first. */
export function groupByDay(expenses: Expense[]): DayGroup[] {
  const map = new Map<string, Expense[]>();
  for (const e of expenses) {
    const list = map.get(e.date);
    if (list) list.push(e);
    else map.set(e.date, [e]);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, items]) => ({
      date,
      items: items.sort((a, b) => b.createdAt - a.createdAt),
      total: items.reduce((s, e) => s + e.amount, 0),
    }));
}

/** Three-letter code for the boarding-pass look: "Goa" -> "GOA", "New Delhi" -> "NEW". */
export function placeCode(place: string): string {
  const letters = place.replace(/[^A-Za-z]/g, '').toUpperCase();
  return (letters || '---').slice(0, 3).padEnd(3, '-');
}
