// Your "month" runs from payday to the day before the next payday, e.g. 5 Dec – 4 Jan.

import { addDaysISO, fromISO, toISO } from './dates';

export interface Period {
  start: string;
  end: string;
}

function daysIn(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** The date in a given month for a day-of-month, using the month's last day when it's shorter. */
export function clampDay(year: number, month: number, day: number): string {
  return toISO(new Date(year, month, Math.min(day, daysIn(year, month))));
}

/** The pay-month a date falls in. Payday 1 gives plain calendar months. */
export function periodOf(date: string, payday: number): Period {
  const d = fromISO(date);
  let y = d.getFullYear();
  let m = d.getMonth();
  const thisMonthPayday = clampDay(y, m, payday);
  if (date < thisMonthPayday) {
    m -= 1;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
  }
  const start = clampDay(y, m, payday);
  const nextM = m === 11 ? 0 : m + 1;
  const nextY = m === 11 ? y + 1 : y;
  const end = addDaysISO(clampDay(nextY, nextM, payday), -1);
  return { start, end };
}

export function shiftPeriod(p: Period, payday: number, by: number): Period {
  if (by === 0) return p;
  return by > 0 ? periodOf(addDaysISO(p.end, 1), payday) : periodOf(addDaysISO(p.start, -1), payday);
}

export function inPeriod(date: string, p: Period): boolean {
  return date >= p.start && date <= p.end;
}

export function formatPeriod(p: Period): string {
  const s = fromISO(p.start);
  const e = fromISO(p.end);
  // Calendar month: just "December 2026".
  if (s.getDate() === 1 && e.getMonth() === s.getMonth()) {
    return s.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }
  const left = s.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const right = e.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(s.getFullYear() !== e.getFullYear() ? { year: 'numeric' } : {}) });
  return `${left} – ${right}`;
}
