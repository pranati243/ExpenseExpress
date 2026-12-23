// Your one account: what you started with, plus everything that moved since.

import type { Expense, Income, Iou, Profile, Trip } from '../db';
import { todayISO } from './dates';
import { inPeriod, type Period } from './periods';

/** Money that actually left the account for a spend (a bill you covered in full leaves in full). */
export const outflowOf = (e: Expense) => e.paid ?? e.amount;

/**
 * Whether an entry moves your balance yet. Entries made before setup, or marked as from before it,
 * were already part of the balance you typed in. Ones dated ahead count when their day comes.
 */
const countsFor = (profile: Profile, today: string) => (x: { createdAt: number; inStart?: boolean; date: string }) => x.createdAt >= profile.setupAt && !x.inStart && x.date <= today;

/** Everything you have: the bank, plus cash once you track it. */
export function currentBalance(profile: Profile, expenses: Expense[], incomes: Income[], ious: Iou[], today = todayISO()): number {
  const counts = countsFor(profile, today);
  let bal = profile.startBalance + (profile.cash?.start ?? 0);
  // Moving money between bank and cash leaves the total alone.
  for (const i of incomes) if (counts(i) && !i.transfer) bal += i.amount;
  for (const e of expenses) if (counts(e)) bal -= outflowOf(e);
  // Buddies paying you back (cash that really came in, not amounts that cancelled out).
  for (const iou of ious) {
    if (iou.direction !== 'owesMe') continue;
    for (const p of iou.payments) if (!p.offset && p.date >= profile.setupDate && p.date <= today) bal += p.amount;
  }
  return bal;
}

/** The wallet id everyday paybacks use for cash. Trips have their own cash wallets. */
export const CASH_WALLET = 'cash';

/** The cash part of your balance; null when you don't track cash. The rest is in the bank. */
export function cashInHand(profile: Profile, expenses: Expense[], incomes: Income[], ious: Iou[], trips: Pick<Trip, 'wallets'>[], today = todayISO()): number | null {
  if (!profile.cash) return null;
  const { start, since } = profile.cash;
  const counts = countsFor(profile, today);
  const wallets = new Set([CASH_WALLET, ...trips.flatMap((t) => t.wallets.filter((w) => w.kind === 'cash').map((w) => w.id))]);
  let cash = start;
  for (const i of incomes) {
    if (i.createdAt < since || !counts(i)) continue;
    if (i.transfer) cash += i.transfer === 'toCash' ? i.amount : -i.amount;
    else if (i.pocket === 'cash') cash += i.amount;
  }
  for (const e of expenses) {
    if (e.createdAt >= since && counts(e) && (e.method === 'cash' || (e.walletId && wallets.has(e.walletId)))) cash -= outflowOf(e);
  }
  for (const iou of ious) {
    if (iou.direction !== 'owesMe') continue;
    for (const p of iou.payments) {
      if (!p.offset && p.walletId && wallets.has(p.walletId) && (p.at ?? 0) >= since && p.date >= profile.setupDate && p.date <= today) cash += p.amount;
    }
  }
  return cash;
}

export interface PeriodSummary {
  /** Real income in the period (balance corrections left out). */
  moneyIn: number;
  /** Your everyday spending in the period (your share of bills). */
  spent: number;
  /** Spending on trips in the period, kept apart from the monthly limit. */
  trips: number;
  /** Things bought with money saved in jars; also kept apart. */
  fromJars: number;
  /** moneyIn minus everyday spending and trips. */
  net: number;
}

export function summarise(period: Period, expenses: Expense[], incomes: Income[]): PeriodSummary {
  let moneyIn = 0;
  let spent = 0;
  let trips = 0;
  let fromJars = 0;
  for (const i of incomes) if (!i.adjustment && inPeriod(i.date, period)) moneyIn += i.amount;
  for (const e of expenses) {
    if (!inPeriod(e.date, period)) continue;
    if (e.tripId) trips += e.amount;
    else if (e.fromJarId) fromJars += e.amount;
    else spent += e.amount;
  }
  return { moneyIn, spent, trips, fromJars, net: moneyIn - spent - trips };
}
