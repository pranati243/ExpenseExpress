import { describe, expect, it } from 'vitest';
import type { Jar, JarMove } from '../db';
import { availableBalances, jarBalances, perMonthToReach, stillNeeded, suggestSplit, totalInJars, tripUseByJar } from './jars';
import type { Expense, Trip } from '../db';

const R = (r: number) => r * 100;
const jar = (id: string, kind: Jar['kind'], target?: number, extra: Partial<Jar> = {}): Jar => ({ id, kind, name: id, target: target === undefined ? undefined : R(target), icon: 'gift', createdAt: id.charCodeAt(0), ...extra });
const move = (jarId: string, amount: number): JarMove => ({ id: Math.random().toString(), jarId, amount: R(amount), date: '2026-12-01', note: '', createdAt: 1 });

describe('jar balances', () => {
  const moves = [move('a', 600), move('a', -100), move('b', 2000)];
  const bal = jarBalances(moves);

  it('adds moves up per jar', () => {
    expect(bal.get('a')).toBe(R(500));
    expect(totalInJars([jar('a', 'wish', 1000), jar('b', 'piggy')], bal)).toBe(R(2500));
  });

  it('leaves out bought items', () => {
    expect(totalInJars([jar('a', 'wish', 1000, { doneAt: 1 }), jar('b', 'piggy')], bal)).toBe(R(2000));
  });

  it('knows what is still needed', () => {
    expect(stillNeeded(jar('a', 'wish', 1000), R(500))).toBe(R(500));
    expect(stillNeeded(jar('b', 'piggy'), R(500))).toBeNull();
  });
});

describe('perMonthToReach', () => {
  it('spreads what is left over the months to the date, in whole rupees', () => {
    expect(perMonthToReach(jar('h', 'piggy', 120000, { targetDate: '2027-12-22' }), R(0), '2026-12-22')).toBe(R(10000));
  });
});

describe('suggestSplit', () => {
  const jars = [
    jar('a-sunglasses', 'wish', 1000),
    jar('b-higher-studies', 'piggy', 120000, { targetDate: '2027-12-22' }),
    jar('c-rainy-day', 'piggy'),
  ];

  it('fills wishes first, then the monthly pace, then shares the rest', () => {
    const s = suggestSplit(R(4000), jars, new Map([['a-sunglasses', R(600)]]), '2026-12-22');
    expect(s.get('a-sunglasses')).toBe(R(400));
    // 3600 left: the studies pace is 10000, so it all goes there.
    expect(s.get('b-higher-studies')).toBe(R(3600));
    expect(s.get('c-rainy-day')).toBeUndefined();
  });

  it('shares leftovers evenly once paces are met', () => {
    const s = suggestSplit(R(13000), jars, new Map(), '2026-12-22');
    expect(s.get('a-sunglasses')).toBe(R(1000));
    expect(s.get('b-higher-studies')).toBe(R(11000));
    expect(s.get('c-rainy-day')).toBe(R(1000));
    expect([...s.values()].reduce((x, y) => x + y)).toBe(R(13000));
  });

  it('suggests nothing when nothing was saved', () => {
    expect(suggestSplit(-500, jars, new Map(), '2026-12-22').size).toBe(0);
  });
});

describe('trips paid from a jar', () => {
  const trips = [{ id: 'goa', fundJarId: 'piggy' } as Trip, { id: 'other' } as Trip];
  const expenses = [
    { id: '1', tripId: 'goa', amount: R(400), paid: R(1200), category: 'food', date: '2026-12-15', note: '', createdAt: 1 },
    { id: '2', tripId: 'goa', amount: R(3000), category: 'stay', date: '2026-12-15', note: '', createdAt: 1 },
    { id: '3', tripId: 'other', amount: R(999), category: 'stay', date: '2026-12-15', note: '', createdAt: 1 },
    { id: '4', amount: R(50), category: 'food', date: '2026-12-15', note: '', createdAt: 1 },
  ] as Expense[];

  it('uses up the jar by what actually left the account for that trip', () => {
    const used = tripUseByJar(trips, expenses);
    expect(used.get('piggy')).toBe(R(4200));
    const left = availableBalances(new Map([['piggy', R(5000)]]), used);
    expect(left.get('piggy')).toBe(R(800));
  });

  it('never goes below zero once the trip costs more than was saved', () => {
    expect(availableBalances(new Map([['piggy', R(3000)]]), tripUseByJar(trips, expenses)).get('piggy')).toBe(0);
  });
});
