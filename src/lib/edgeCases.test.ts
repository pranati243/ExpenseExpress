import { describe, expect, it } from 'vitest';
import type { Expense, Income, JarMove, Profile, Trip } from '../db';
import { parseBackup } from './backup';
import { currentBalance } from './balance';
import { jarMoney } from './jars';
import { dueDates, startAfterDayChange } from './recurring';

const R = (r: number) => r * 100;
const spend = (x: Partial<Expense>): Expense => ({ id: 'e', amount: 0, category: 'food', date: '2026-12-10', note: '', createdAt: 100, ...x });

describe('dates and the balance', () => {
  const profile: Profile = { id: 'me', name: 'A', startBalance: R(1000), setupAt: 50, setupDate: '2026-12-05', payday: 1 };
  it('waits for the day of a spend dated ahead', () => {
    const e = [spend({ amount: R(100), date: '2026-12-25' })];
    expect(currentBalance(profile, e, [], [], '2026-12-22')).toBe(R(1000));
    expect(currentBalance(profile, e, [], [], '2026-12-25')).toBe(R(900));
  });
  it('skips what was already in the starting balance, but not older entries without the mark', () => {
    const i: Income[] = [{ id: 'i', amount: R(50), date: '2026-12-01', source: 'gift', note: '', inStart: true, createdAt: 100 }];
    expect(currentBalance(profile, [spend({ amount: R(100), date: '2026-12-01', inStart: true })], i, [], '2026-12-22')).toBe(R(1000));
    expect(currentBalance(profile, [spend({ amount: R(100), date: '2026-12-01' })], [], [], '2026-12-22')).toBe(R(900));
  });
});

describe('a jar whose trip overspent', () => {
  const trips = [{ id: 't', fundJarId: 'j' } as Trip];
  const put = (amount: number, createdAt: number): JarMove => ({ id: String(createdAt), jarId: 'j', amount: R(amount), date: '2026-12-01', note: '', createdAt });
  it('keeps money added afterwards', () => {
    const over = [spend({ tripId: 't', amount: R(5000), createdAt: 2 })];
    expect(jarMoney([put(3000, 1)], trips, over, '2026-12-22').get('j')).toBe(0);
    expect(jarMoney([put(3000, 1), put(1000, 3)], trips, over, '2026-12-22').get('j')).toBe(R(1000));
  });
});

describe('startAfterDayChange', () => {
  const rent = { dayOfMonth: 10, startDate: '2026-11-01', lastRunDate: '2026-12-22' };
  const next = (rule: typeof rent, day: number) => dueDates({ dayOfMonth: day, startDate: startAfterDayChange(rule, day) }, rule.lastRunDate, '2027-02-28')[0];
  it('does not pay twice in a month', () => {
    expect(next(rent, 28)).toBe('2027-01-28');
    expect(next({ ...rent, lastRunDate: '2027-01-10' }, 28)).toBe('2027-02-28');
  });
  it('still pays this month when it had not been paid yet', () => {
    expect(next({ ...rent, dayOfMonth: 25 }, 28)).toBe('2026-12-28');
  });
});

describe('restoring a trip with a blank date', () => {
  it('uses the other date', () => {
    const t = { id: 't', name: 'X', startDate: '', endDate: '2026-12-26', budget: 0, wallets: [], people: [] };
    const b = parseBackup(JSON.stringify({ kind: 'expenseexpress-backup', version: 6, exportedAt: '2026-12-22T00:00:00Z', trips: [t], expenses: [], ious: [], categories: [] }));
    expect(b.trips[0].startDate).toBe('2026-12-26');
  });
});
