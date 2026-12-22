// Your one account: what you started with, plus everything that moved since.

import type { Expense, Income, Iou, Profile } from '../db';
import { todayISO } from './dates';
import { inPeriod, type Period } from './periods';

/** Money that actually left the account for a spend (a bill you covered in full leaves in full). */
export const outflowOf = (e: Expense) => e.paid ?? e.amount;

export function currentBalance(profile: Profile, expenses: Expense[], incomes: Income[], ious: Iou[], today = todayISO()): number {
  // Entries made before setup, or marked as from before it, were already part of the balance you
  // typed in. Ones dated ahead count when their day comes.
  const counts = (x: { createdAt: number; inStart?: boolean; date: string }) => x.createdAt >= profile.setupAt && !x.inStart && x.date <= today;
  let bal = profile.startBalance;
  for (const i of incomes) if (counts(i)) bal += i.amount;
  for (const e of expenses) if (counts(e)) bal -= outflowOf(e);
  // Buddies paying you back (cash that really came in, not amounts that cancelled out).
  for (const iou of ious) {
    if (iou.direction !== 'owesMe') continue;
    for (const p of iou.payments) if (!p.offset && p.date >= profile.setupDate && p.date <= today) bal += p.amount;
  }
  return bal;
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
