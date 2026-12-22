// Working out when monthly items (income, autopays) are due. Pure date maths; the database part is in recurringRun.ts.

import type { Recurring } from '../db';
import { addDaysISO, fromISO, toISO } from './dates';
import { clampDay } from './periods';

/** Every due date of a monthly rule after `after` (exclusive) up to `upTo` (inclusive). */
export function dueDates(rule: Pick<Recurring, 'dayOfMonth' | 'startDate' | 'endDate'>, after: string, upTo: string): string[] {
  const from = after >= rule.startDate ? addDaysISO(after, 1) : rule.startDate;
  const last = rule.endDate && rule.endDate < upTo ? rule.endDate : upTo;
  if (from > last) return [];
  const out: string[] = [];
  const f = fromISO(from);
  let y = f.getFullYear();
  let m = f.getMonth();
  for (let guard = 0; guard < 600; guard++) {
    const due = clampDay(y, m, rule.dayOfMonth);
    if (due > last) break;
    if (due >= from) out.push(due);
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
  }
  return out;
}

/** The next date a rule will happen on, after today. */
export function nextDue(rule: Pick<Recurring, 'dayOfMonth' | 'startDate' | 'endDate'>, today: string): string | null {
  const far = addDaysISO(today, 62);
  return dueDates(rule, today, far)[0] ?? null;
}

/**
 * Where a new monthly rule starts. If this month's date is today or still ahead and you've
 * already paid it, the first one the app adds is next month's.
 */
export function ruleStartDate(dayOfMonth: number, today: string, alreadyDoneThisMonth: boolean): string {
  const d = fromISO(today);
  const thisMonth = clampDay(d.getFullYear(), d.getMonth(), dayOfMonth);
  if (alreadyDoneThisMonth && thisMonth >= today) return addDaysISO(thisMonth, 1);
  return today;
}

/** This month's date for a rule is still to come (or is today). */
export function dueLaterThisMonth(dayOfMonth: number, today: string): boolean {
  const d = fromISO(today);
  return clampDay(d.getFullYear(), d.getMonth(), dayOfMonth) >= today;
}

/** Due dates between two dates (inclusive), for showing what's coming. */
export function dueBetween(rule: Pick<Recurring, 'dayOfMonth' | 'startDate' | 'endDate' | 'lastRunDate'>, from: string, to: string): string[] {
  const after = rule.lastRunDate && rule.lastRunDate >= addDaysISO(from, -1) ? rule.lastRunDate : addDaysISO(from, -1);
  return dueDates(rule, after, to);
}

/**
 * When you move a monthly rule to another day: if this month's was already added (or skipped),
 * the new day starts next month, so it never happens twice in one month.
 */
export function startAfterDayChange(rule: Pick<Recurring, 'dayOfMonth' | 'startDate' | 'endDate' | 'lastRunDate'>, newDay: number): string {
  if (newDay === rule.dayOfMonth || !rule.lastRunDate) return rule.startDate;
  const handled = dueDates(rule, addDaysISO(rule.lastRunDate, -32), rule.lastRunDate).at(-1);
  if (!handled) return rule.startDate;
  const d = fromISO(handled);
  const nextMonth = toISO(new Date(d.getFullYear(), d.getMonth() + 1, 1));
  return nextMonth > rule.startDate ? nextMonth : rule.startDate;
}
