// The monthly wrap-up and the "safe to spend" figure, for one pay-month.

import type { Expense, Income, Profile, Recurring } from '../db';
import { inPeriod, shiftPeriod, type Period } from './periods';
import { addDaysISO, daysBetween } from './dates';
import { dueBetween } from './recurring';
import { groupByType, type CategoryTotal, type DayTotal } from './wrapup';

export interface MonthWrap {
  period: Period;
  /** today is inside the period. */
  current: boolean;
  /** The period has ended. */
  done: boolean;
  moneyIn: number;
  /** Everyday spending (counts toward the limit). */
  spent: number;
  trips: number;
  /** Bought with jar savings (not counted in spending or saved). */
  fromJars: number;
  jarBuys: Expense[];
  /** moneyIn minus spending and trips; negative means more went out than came in. */
  saved: number;
  limit: number | null;
  /** limit minus spent; negative when over. */
  limitLeft: number | null;
  autopaysPaid: number;
  categories: CategoryTotal[];
  days: DayTotal[];
  perDay: number;
  biggestDay: DayTotal | null;
  top: Expense[];
  incomeBySource: { source: string; amount: number }[];
  tripTotals: { tripId: string; amount: number }[];
  /** Everyday spending in the month before, for comparison. */
  prevSpent: number;
  entries: number;
}

export function monthWrap(period: Period, profile: Profile, expenses: Expense[], incomes: Income[], today: string): MonthWrap {
  const everyday = expenses.filter((e) => !e.tripId && !e.fromJarId && inPeriod(e.date, period));
  const jarBuys = expenses.filter((e) => e.fromJarId && inPeriod(e.date, period));
  const tripSpends = expenses.filter((e) => e.tripId && inPeriod(e.date, period));
  const ins = incomes.filter((i) => !i.adjustment && inPeriod(i.date, period));

  const spent = everyday.reduce((s, e) => s + e.amount, 0);
  const trips = tripSpends.reduce((s, e) => s + e.amount, 0);
  const moneyIn = ins.reduce((s, i) => s + i.amount, 0);
  const limit = profile.spendLimit && profile.spendLimit > 0 ? profile.spendLimit : null;

  const catMap = new Map<string, Expense[]>();
  for (const e of everyday) if (e.amount > 0) catMap.set(e.category, [...(catMap.get(e.category) ?? []), e]);
  const categories: CategoryTotal[] = [...catMap]
    .map(([id, items]) => {
      const amount = items.reduce((s, e) => s + e.amount, 0);
      const sorted = items.sort((a, b) => b.amount - a.amount || a.date.localeCompare(b.date));
      return { id, amount, count: items.length, share: spent > 0 ? amount / spent : 0, items: sorted, groups: groupByType(sorted) };
    })
    .sort((a, b) => b.amount - a.amount);

  const current = today >= period.start && today <= period.end;
  const lastDay = current ? today : period.end;
  const dayCount = today < period.start ? 0 : daysBetween(period.start, lastDay) + 1;
  const byDay = new Map<string, number>();
  for (const e of everyday) byDay.set(e.date, (byDay.get(e.date) ?? 0) + e.amount);
  const days: DayTotal[] = Array.from({ length: dayCount }, (_, i) => {
    const date = addDaysISO(period.start, i);
    return { date, amount: byDay.get(date) ?? 0 };
  });
  const biggestDay = days.reduce<DayTotal | null>((b, d) => (d.amount > 0 && (!b || d.amount > b.amount) ? d : b), null);

  const srcMap = new Map<string, number>();
  for (const i of ins) srcMap.set(i.source, (srcMap.get(i.source) ?? 0) + i.amount);
  const tripMap = new Map<string, number>();
  for (const e of tripSpends) tripMap.set(e.tripId!, (tripMap.get(e.tripId!) ?? 0) + e.amount);

  const prev = shiftPeriod(period, profile.payday, -1);
  const prevSpent = expenses.filter((e) => !e.tripId && !e.fromJarId && inPeriod(e.date, prev)).reduce((s, e) => s + e.amount, 0);

  return {
    period,
    current,
    done: today > period.end,
    moneyIn,
    spent,
    trips,
    fromJars: jarBuys.reduce((s, e) => s + e.amount, 0),
    jarBuys,
    saved: moneyIn - spent - trips,
    limit,
    limitLeft: limit === null ? null : limit - spent,
    autopaysPaid: everyday.filter((e) => e.recurringId).reduce((s, e) => s + e.amount, 0),
    categories,
    days,
    perDay: dayCount ? Math.round(spent / dayCount / 100) * 100 : 0,
    biggestDay,
    top: everyday.filter((e) => e.amount > 0).sort((a, b) => b.amount - a.amount).slice(0, 5),
    incomeBySource: [...srcMap].map(([source, amount]) => ({ source, amount })).sort((a, b) => b.amount - a.amount),
    tripTotals: [...tripMap].map(([tripId, amount]) => ({ tripId, amount })).sort((a, b) => b.amount - a.amount),
    prevSpent,
    entries: everyday.length + ins.length,
  };
}

export interface SafeToSpend {
  limit: number;
  spent: number;
  /** Autopays still due before the month ends; they'll count toward the limit. */
  upcoming: number;
  /** What you can still spend without going over, after those autopays. */
  safe: number;
  daysLeft: number;
  /** safe spread over the days left, today included. */
  perDay: number;
}

export function safeToSpend(limit: number, period: Period, expenses: Expense[], rules: Recurring[], today: string): SafeToSpend {
  const spent = expenses.filter((e) => !e.tripId && !e.fromJarId && inPeriod(e.date, period)).reduce((s, e) => s + e.amount, 0);
  const upcoming = rules
    .filter((r) => r.kind === 'out' && !r.paused)
    .reduce((s, r) => s + dueBetween(r, today, period.end).length * r.amount, 0);
  const safe = limit - spent - upcoming;
  const daysLeft = Math.max(1, daysBetween(today, period.end) + 1);
  // Whole rupees a day, rounded down so following it never tips you over.
  return { limit, spent, upcoming, safe, daysLeft, perDay: safe > 0 ? Math.floor(safe / daysLeft / 100) * 100 : 0 };
}

/** Total of monthly income rules: what you expect to come in each month. */
export function expectedIncome(rules: Recurring[]): number {
  return rules.filter((r) => r.kind === 'in' && !r.paused).reduce((s, r) => s + r.amount, 0);
}

/** Total of autopays per month. */
export function monthlyAutopays(rules: Recurring[]): number {
  return rules.filter((r) => r.kind === 'out' && !r.paused).reduce((s, r) => s + r.amount, 0);
}
