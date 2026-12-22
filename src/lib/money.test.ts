import { describe, expect, it } from 'vitest';
import type { Expense, Income, Iou, Profile } from '../db';
import { currentBalance, summarise } from './balance';
import { formatPeriod, periodOf, shiftPeriod } from './periods';
import { dueBetween, dueDates, dueLaterThisMonth, nextDue, ruleStartDate } from './recurring';
import { addDaysISO } from './dates';

const R = (r: number) => r * 100;

describe('periodOf', () => {
  it('payday 1 is the calendar month', () => {
    expect(periodOf('2026-12-17', 1)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(formatPeriod(periodOf('2026-12-17', 1))).toBe('December 2026');
  });

  it('runs from payday to the day before the next one', () => {
    expect(periodOf('2026-12-17', 5)).toEqual({ start: '2026-12-05', end: '2027-01-04' });
    expect(periodOf('2026-12-03', 5)).toEqual({ start: '2026-11-05', end: '2026-12-04' });
  });

  it('uses the last day in short months', () => {
    expect(periodOf('2027-02-28', 31)).toEqual({ start: '2027-02-28', end: '2027-03-30' });
    expect(periodOf('2027-02-10', 31)).toEqual({ start: '2027-01-31', end: '2027-02-27' });
  });

  it('steps to the next and previous month', () => {
    const p = periodOf('2026-12-17', 5);
    expect(shiftPeriod(p, 5, 1)).toEqual({ start: '2027-01-05', end: '2027-02-04' });
    expect(shiftPeriod(p, 5, -1)).toEqual({ start: '2026-11-05', end: '2026-12-04' });
  });
});

describe('dueDates', () => {
  const rule = { dayOfMonth: 5, startDate: '2026-12-18' };

  it('lists every missed date, once', () => {
    expect(dueDates(rule, '2026-12-17', '2027-03-10')).toEqual(['2027-01-05', '2027-02-05', '2027-03-05']);
    expect(dueDates(rule, '2027-02-05', '2027-03-10')).toEqual(['2027-03-05']);
  });

  it('does not run before the start date or after the end date', () => {
    expect(dueDates(rule, '2026-12-01', '2026-12-31')).toEqual([]);
    expect(dueDates({ ...rule, endDate: '2027-01-31' }, '2026-12-17', '2027-06-30')).toEqual(['2027-01-05']);
  });

  it('handles the 31st in short months', () => {
    expect(dueDates({ dayOfMonth: 31, startDate: '2027-01-01' }, '2026-12-31', '2027-03-31')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
  });

  it('knows the next date', () => {
    expect(nextDue(rule, '2026-12-20')).toBe('2027-01-05');
  });
});

describe('currentBalance', () => {
  const profile: Profile = { id: 'me', name: 'P', startBalance: R(10000), setupAt: 1000, setupDate: '2026-12-17', payday: 5 };
  const exp = (amount: number, createdAt: number, extra: Partial<Expense> = {}): Expense => ({
    id: String(Math.random()),
    amount: R(amount),
    category: 'food',
    date: '2026-12-18',
    note: '',
    createdAt,
    ...extra,
  });

  it('starts from what you entered and only counts what came after', () => {
    const expenses = [exp(500, 2000), exp(9999, 10), exp(300, 3000, { tripId: 't' })];
    const incomes: Income[] = [{ id: 'i', amount: R(2000), date: '2026-12-20', source: 'gift', note: '', createdAt: 4000 }];
    expect(currentBalance(profile, expenses, incomes, [])).toBe(R(10000 - 500 - 300 + 2000));
  });

  it('takes the whole bill out when you paid for others, and adds what they pay back', () => {
    const expenses = [exp(400, 2000, { paid: R(1200), tripId: 't' })];
    const ious: Iou[] = [
      {
        id: 'o',
        tripId: 't',
        personId: 'a',
        direction: 'owesMe',
        amount: R(800),
        reason: '',
        category: 'food',
        date: '2026-12-18',
        payments: [
          { id: 'p1', amount: R(500), date: '2026-12-19' },
          { id: 'p2', amount: R(100), date: '2026-12-19', offset: true },
        ],
        createdAt: 1,
      },
    ];
    expect(currentBalance(profile, expenses, [], ious)).toBe(R(10000 - 1200 + 500));
  });
});

describe('summarise', () => {
  it('keeps trips apart from everyday spending and ignores balance corrections', () => {
    const period = { start: '2026-12-05', end: '2027-01-04' };
    const expenses: Expense[] = [
      { id: '1', amount: R(600), category: 'food', date: '2026-12-10', note: '', createdAt: 1 },
      { id: '2', amount: R(4000), category: 'stay', date: '2026-12-12', note: '', tripId: 't', createdAt: 1 },
      { id: '3', amount: R(50), category: 'food', date: '2026-12-01', note: '', createdAt: 1 },
    ];
    const incomes: Income[] = [
      { id: 'a', amount: R(10000), date: '2026-12-05', source: 'stipend', note: '', createdAt: 1 },
      { id: 'b', amount: R(-300), date: '2026-12-06', source: 'adjust', note: '', adjustment: true, createdAt: 1 },
    ];
    expect(summarise(period, expenses, incomes)).toEqual({ moneyIn: R(10000), spent: R(600), trips: R(4000), fromJars: 0, net: R(5400) });
  });
});

describe('ruleStartDate', () => {
  it('starts today when nothing has been paid yet', () => {
    expect(ruleStartDate(25, '2026-12-22', false)).toBe('2026-12-22');
    expect(dueDates({ dayOfMonth: 25, startDate: '2026-12-22' }, '2026-12-21', '2027-01-31')).toEqual(['2026-12-25', '2027-01-25']);
  });

  it("skips this month's date when it's already paid", () => {
    const start = ruleStartDate(25, '2026-12-22', true);
    expect(dueDates({ dayOfMonth: 25, startDate: start }, addDaysISO(start, -1), '2027-01-31')).toEqual(['2027-01-25']);
  });

  it('a date that already passed this month starts next month either way', () => {
    expect(dueDates({ dayOfMonth: 3, startDate: ruleStartDate(3, '2026-12-22', false) }, '2026-12-21', '2027-01-31')).toEqual(['2027-01-03']);
    expect(dueLaterThisMonth(3, '2026-12-22')).toBe(false);
    expect(dueLaterThisMonth(22, '2026-12-22')).toBe(true);
  });

  it('lists what is coming, leaving out dates already handled or skipped', () => {
    expect(dueBetween({ dayOfMonth: 25, startDate: '2026-12-01', lastRunDate: '2026-12-25' }, '2026-12-22', '2027-01-31')).toEqual(['2027-01-25']);
    expect(dueBetween({ dayOfMonth: 25, startDate: '2026-12-01', lastRunDate: '2026-12-20' }, '2026-12-22', '2027-01-31')).toEqual(['2026-12-25', '2027-01-25']);
  });
});
