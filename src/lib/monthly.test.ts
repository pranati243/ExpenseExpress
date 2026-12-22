import { describe, expect, it } from 'vitest';
import type { Expense, Income, Profile, Recurring } from '../db';
import { expectedIncome, monthWrap, safeToSpend } from './monthly';

const R = (r: number) => r * 100;
const profile: Profile = { id: 'me', name: 'A', startBalance: 0, setupAt: 0, setupDate: '2026-11-01', payday: 5, spendLimit: R(6000) };
let n = 0;
const exp = (amount: number, date: string, extra: Partial<Expense> = {}): Expense => ({ id: `e${++n}`, amount: R(amount), category: 'food', date, note: '', createdAt: n, ...extra });
const period = { start: '2026-12-05', end: '2027-01-04' };

const expenses = [
  exp(1000, '2026-12-06'),
  exp(500, '2026-12-06', { category: 'transport', subtypeId: 'st-fuel' }),
  exp(4000, '2026-12-22', { category: 'stay', recurringId: 'rent' }),
  exp(3000, '2026-12-10', { tripId: 't1' }),
  exp(700, '2026-11-20'),
];
const incomes: Income[] = [
  { id: 'i1', amount: R(10000), date: '2026-12-05', source: 'stipend', note: '', createdAt: 1 },
  { id: 'i2', amount: R(-200), date: '2026-12-07', source: 'adjust', note: '', adjustment: true, createdAt: 1 },
];

describe('monthWrap', () => {
  const w = monthWrap(period, profile, expenses, incomes, '2026-12-22');

  it('splits everyday spending, trips and what was saved', () => {
    expect(w.moneyIn).toBe(R(10000));
    expect(w.spent).toBe(R(5500));
    expect(w.trips).toBe(R(3000));
    expect(w.saved).toBe(R(1500));
    expect(w.limitLeft).toBe(R(500));
    expect(w.autopaysPaid).toBe(R(4000));
    expect(w.prevSpent).toBe(R(700));
  });

  it('ranks categories and counts days so far', () => {
    expect(w.categories.map((c) => c.id)).toEqual(['stay', 'food', 'transport']);
    expect(w.days).toHaveLength(18);
    expect(w.biggestDay?.date).toBe('2026-12-22');
    expect(w.current).toBe(true);
    expect(w.tripTotals).toEqual([{ tripId: 't1', amount: R(3000) }]);
  });
});

describe('safeToSpend', () => {
  const rules: Recurring[] = [
    { id: 'spotify', kind: 'out', label: 'Spotify', amount: R(119), dayOfMonth: 25, startDate: '2026-12-01', lastRunDate: '2026-12-22', createdAt: 1 },
    { id: 'gym', kind: 'out', label: 'Gym', amount: R(800), dayOfMonth: 1, startDate: '2026-12-01', lastRunDate: '2026-12-22', createdAt: 1 },
    { id: 'pay', kind: 'in', label: 'Stipend', amount: R(10000), dayOfMonth: 5, startDate: '2026-12-01', createdAt: 1 },
  ];

  it('takes autopays still due this month off what is safe to spend', () => {
    const s = safeToSpend(R(6000), period, expenses, rules, '2026-12-22');
    expect(s.spent).toBe(R(5500));
    expect(s.upcoming).toBe(R(119 + 800));
    expect(s.safe).toBe(R(6000 - 5500 - 919));
    expect(s.daysLeft).toBe(14);
    expect(s.perDay).toBe(0);
  });

  it('knows the expected monthly income', () => {
    expect(expectedIncome(rules)).toBe(R(10000));
  });
});
