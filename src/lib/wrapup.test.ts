import { describe, expect, it } from 'vitest';
import type { Expense, Iou, Trip } from '../db';
import { computeWrapup, groupByType } from './wrapup';

const R = (rupees: number) => rupees * 100;

const trip: Trip = {
  id: 't',
  name: 'Goa',
  from: 'Mumbai',
  to: 'Goa',
  startDate: '2026-12-14',
  endDate: '2026-12-17',
  budget: R(10000),
  wallets: [
    { id: 'cash', name: 'Cash', kind: 'cash', starting: R(5000) },
    { id: 'upi', name: 'UPI', kind: 'upi', starting: R(5000) },
  ],
  people: [{ id: 'jane', name: 'Jane' }],
  createdAt: 0,
};

let n = 0;
const exp = (amount: number, date: string, category: Expense['category'], extra: Partial<Expense> = {}): Expense => ({
  id: `e${++n}`,
  tripId: 't',
  amount: R(amount),
  category,
  date,
  note: '',
  walletId: 'cash',
  createdAt: n,
  ...extra,
});

const expenses: Expense[] = [
  exp(3000, '2026-12-01', 'transport'),
  exp(1200, '2026-12-14', 'food'),
  exp(800, '2026-12-14', 'stay'),
  // Shared bill: you paid 1000, your share 500, Jane owes you 500.
  exp(500, '2026-12-16', 'food', { paid: R(1000), split: { total: R(1000), payers: [{ who: 'me', amount: R(1000) }], shares: [{ who: 'me', amount: R(500) }, { who: 'jane', amount: R(500) }], mode: 'equal' } }),
];

const ious: Iou[] = [
  { id: 'i1', tripId: 't', personId: 'jane', direction: 'owesMe', amount: R(500), reason: '', category: 'food', date: '2026-12-16', payments: [], createdAt: 1 },
  { id: 'i2', tripId: 't', personId: 'jane', direction: 'iOwe', amount: R(200), reason: '', category: 'activities', date: '2026-12-17', payments: [], createdAt: 2 },
];

describe('computeWrapup', () => {
  const w = computeWrapup(trip, expenses, ious, '2026-12-20');

  it('works out savings against the budget, before and after settling', () => {
    expect(w.status).toBe('completed');
    expect(w.spent).toBe(R(5500));
    expect(w.saved).toBe(R(4500));
    expect(w.savedAfterSettling).toBe(R(4300));
  });

  it('ranks categories largest first with shares of the total', () => {
    expect(w.categories.map((c) => c.id)).toEqual(['transport', 'food', 'stay']);
    expect(w.categories[1].amount).toBe(R(1700));
    expect(w.categories[0].share).toBeCloseTo(3000 / 5500);
  });

  it('lists every trip day, including quiet ones', () => {
    expect(w.days.map((d) => d.amount)).toEqual([R(2000), 0, R(500), 0]);
    expect(w.biggestDay).toEqual({ date: '2026-12-14', amount: R(2000) });
    expect(w.perDay).toBe(R(625));
    expect(w.quietDays).toBe(2);
  });

  it('tracks wallet money now and once everyone settles', () => {
    // Cash: 5000 - (3000 + 1200 + 800 + 1000 paid in full) = -1000; UPI 5000.
    expect(w.walletsLeft).toBe(R(4000));
    expect(w.walletsAfterSettling).toBe(R(4300));
  });

  it('summarises buddies', () => {
    expect(w.buddies).toEqual([{ personId: 'jane', youCovered: R(500), theyCovered: R(200), openNet: R(300) }]);
    expect(w.sharedBills).toBe(1);
  });

  it('only shows days so far while the trip is on', () => {
    const live = computeWrapup(trip, expenses, ious, '2026-12-15');
    expect(live.status).toBe('ongoing');
    expect(live.days).toHaveLength(2);
  });
});

describe('groupByType', () => {
  it('totals each type, largest first, with untyped spends last', () => {
    const items = [
      exp(500, '2026-12-14', 'transport', { subtypeId: 'st-fuel' }),
      exp(2000, '2026-12-14', 'transport'),
      exp(1200, '2026-12-15', 'transport', { subtypeId: 'st-train' }),
      exp(700, '2026-12-16', 'transport', { subtypeId: 'st-fuel' }),
    ];
    const groups = groupByType(items);
    expect(groups.map((g) => [g.subtypeId, g.amount])).toEqual([
      ['st-fuel', R(1200)],
      ['st-train', R(1200)],
      [undefined, R(2000)],
    ]);
    expect(groups[0].items).toHaveLength(2);
  });
});
