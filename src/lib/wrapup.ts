// Everything the end-of-trip wrap-up shows, worked out in one pass from the trip's records.

import type { Expense, Iou, Phase, Trip } from '../db';
import { computeStats, tripLength, tripStatus, type TripStatus, type WalletStat } from './calc';
import type { CategoryId } from './categories';
import { addDaysISO, daysBetween, todayISO } from './dates';

export interface CategoryTotal {
  id: CategoryId;
  amount: number;
  count: number;
  /** 0..1 of total spent. */
  share: number;
  /** The spends in this category, largest first. */
  items: Expense[];
  /** The same spends split by type (e.g. Fuel, Train), largest first; spends with no type come last. */
  groups: TypeGroup[];
}

export interface TypeGroup {
  /** Undefined for spends that have no type. */
  subtypeId?: string;
  amount: number;
  items: Expense[];
}

export function groupByType(items: Expense[]): TypeGroup[] {
  const map = new Map<string, TypeGroup>();
  for (const e of items) {
    const key = e.subtypeId ?? '';
    const g = map.get(key) ?? { subtypeId: e.subtypeId, amount: 0, items: [] };
    g.amount += e.amount;
    g.items.push(e);
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => {
    if (!a.subtypeId !== !b.subtypeId) return a.subtypeId ? -1 : 1;
    return b.amount - a.amount;
  });
}

export interface DayTotal {
  date: string;
  amount: number;
}

export interface BuddySummary {
  personId: string;
  /** What you fronted for them over the trip (IOUs they owed you, original amounts). */
  youCovered: number;
  /** What they fronted for you. */
  theyCovered: number;
  /** Still open: positive means they owe you. */
  openNet: number;
}

export interface Wrapup {
  status: TripStatus;
  spent: number;
  budget: number;
  /** budget - spent; null without a budget. Negative means over. */
  saved: number | null;
  /** Saved after you settle everything you still owe. */
  savedAfterSettling: number | null;
  youOwe: number;
  owedToYou: number;
  byPhase: Record<Phase, number>;
  categories: CategoryTotal[];
  /** One entry per trip day so far, zero days included. */
  days: DayTotal[];
  biggestDay: DayTotal | null;
  /** Average over the days in `days`. */
  perDay: number;
  quietDays: number;
  top: Expense[];
  entries: number;
  sharedBills: number;
  wallets: WalletStat[];
  startingTotal: number;
  walletsLeft: number;
  /** Money in wallets once everyone has settled up both ways. */
  walletsAfterSettling: number;
  buddies: BuddySummary[];
  tripDays: number;
  daysShown: number;
}

export function computeWrapup(trip: Trip, expenses: Expense[], ious: Iou[], today = todayISO()): Wrapup {
  const stats = computeStats(trip, expenses, ious, today);
  const status = tripStatus(trip, today);
  const tripDays = tripLength(trip);

  // Categories, largest first.
  const catMap = new Map<CategoryId, { amount: number; count: number; items: Expense[] }>();
  for (const e of expenses) {
    if (e.amount <= 0) continue;
    const c = catMap.get(e.category) ?? { amount: 0, count: 0, items: [] };
    c.amount += e.amount;
    c.count += 1;
    c.items.push(e);
    catMap.set(e.category, c);
  }
  const categories = [...catMap]
    .map(([id, v]) => ({
      id,
      ...v,
      items: v.items.sort((a, b) => b.amount - a.amount || a.date.localeCompare(b.date)),
      groups: groupByType(v.items),
      share: stats.spent > 0 ? v.amount / stats.spent : 0,
    }))
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));

  // Day by day across the trip dates (up to today while the trip is on).
  const lastDay = status === 'ongoing' ? today : trip.endDate;
  const daysShown = status === 'upcoming' ? 0 : daysBetween(trip.startDate, lastDay) + 1;
  const dayMap = new Map<string, number>();
  for (const e of expenses) dayMap.set(e.date, (dayMap.get(e.date) ?? 0) + e.amount);
  const days: DayTotal[] = [];
  for (let i = 0; i < daysShown; i++) {
    const date = addDaysISO(trip.startDate, i);
    days.push({ date, amount: dayMap.get(date) ?? 0 });
  }
  const daysTotal = days.reduce((s, d) => s + d.amount, 0);
  const biggestDay = days.reduce<DayTotal | null>((best, d) => (d.amount > 0 && (!best || d.amount > best.amount) ? d : best), null);

  const top = expenses
    .filter((e) => e.amount > 0)
    .slice()
    .sort((a, b) => b.amount - a.amount || a.createdAt - b.createdAt)
    .slice(0, 5);

  const buddies: BuddySummary[] = trip.people
    .map((p) => {
      let youCovered = 0;
      let theyCovered = 0;
      let openNet = 0;
      for (const i of ious) {
        if (i.personId !== p.id) continue;
        const left = Math.max(0, i.amount - i.payments.reduce((s, x) => s + x.amount, 0));
        if (i.direction === 'owesMe') {
          youCovered += i.amount;
          openNet += left;
        } else {
          theyCovered += i.amount;
          openNet -= left;
        }
      }
      return { personId: p.id, youCovered, theyCovered, openNet };
    })
    .filter((b) => b.youCovered > 0 || b.theyCovered > 0)
    .sort((a, b) => b.youCovered + b.theyCovered - (a.youCovered + a.theyCovered));

  const walletsLeft = stats.wallets.reduce((s, w) => s + w.left, 0);
  // Money still owed moves through wallets when it's settled; offsets would net the same.
  const walletsAfterSettling = walletsLeft + stats.owedToYou - stats.youOwe;

  const saved = trip.budget > 0 ? trip.budget - stats.spent : null;

  return {
    status,
    spent: stats.spent,
    budget: trip.budget,
    saved,
    savedAfterSettling: saved === null ? null : saved - stats.youOwe,
    youOwe: stats.youOwe,
    owedToYou: stats.owedToYou,
    byPhase: stats.byPhase,
    categories,
    days,
    biggestDay,
    perDay: daysShown > 0 ? Math.round(daysTotal / daysShown) : 0,
    quietDays: days.filter((d) => d.amount === 0).length,
    top,
    entries: expenses.length,
    sharedBills: expenses.filter((e) => e.split).length,
    wallets: stats.wallets,
    startingTotal: stats.startingTotal,
    walletsLeft,
    walletsAfterSettling,
    buddies,
    tripDays,
    daysShown,
  };
}
