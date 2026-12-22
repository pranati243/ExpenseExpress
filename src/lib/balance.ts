// Your one account: what you started with, plus everything that moved since.

import type { Expense, Income, Iou, Profile } from '../db';
import { inPeriod, type Period } from './periods';

/** Money that actually left the account for a spend (a bill you covered in full leaves in full). */
export const outflowOf = (e: Expense) => e.paid ?? e.amount;

export function currentBalance(profile: Profile, expenses: Expense[], incomes: Income[], ious: Iou[]): number {
  let bal = profile.startBalance;
  // Entries made before setup were already part of the balance you typed in.
  for (const i of incomes) if (i.createdAt >= profile.setupAt) bal += i.amount;
  for (const e of expenses) if (e.createdAt >= profile.setupAt) bal -= outflowOf(e);
  // Buddies paying you back (cash that really came in, not amounts that cancelled out).
  for (const iou of ious) {
    if (iou.direction !== 'owesMe') continue;
    for (const p of iou.payments) if (!p.offset && p.date >= profile.setupDate) bal += p.amount;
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
