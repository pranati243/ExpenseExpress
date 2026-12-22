import { describe, expect, it } from 'vitest';
import { BACKUP_KIND, parseBackup, planImport, type Backup } from './backup';

const trip = (id: string, name: string) => ({
  id,
  name,
  from: '',
  to: 'Goa',
  startDate: '2026-12-14',
  endDate: '2026-12-19',
  budget: 0,
  wallets: [],
  people: [],
  createdAt: 0,
});

const sample: Backup = {
  kind: BACKUP_KIND,
  version: 6,
  exportedAt: '2026-12-17T10:00:00.000Z',
  trips: [trip('a', 'Goa'), trip('b', 'Manali')],
  expenses: [{ id: 'e1', tripId: 'a', amount: 5000, category: 'food', date: '2026-12-15', note: '', createdAt: 1 }],
  ious: [{ id: 'i1', tripId: 'b', personId: 'p', direction: 'owesMe', amount: 100, reason: '', category: 'food', date: '2026-12-15', payments: [], createdAt: 1 }],
  categories: [{ id: 'c-1', label: 'Gifts', color: '#B5442E', icon: 'gift', createdAt: 1 }],
  subtypes: [{ id: 'st-metro', categoryId: 'transport', label: 'Metro', icon: 'train', createdAt: 1 }],
  profile: { id: 'me', name: 'P', startBalance: 1000000, setupAt: 1, setupDate: '2026-12-17', payday: 5 },
  incomes: [{ id: 'in1', amount: 1000000, date: '2027-01-05', source: 'stipend', note: '', createdAt: 2 }],
  recurring: [{ id: 'r1', kind: 'in', label: 'Stipend', amount: 1000000, dayOfMonth: 5, startDate: '2026-12-18', source: 'stipend', createdAt: 1 }],
  jars: [{ id: 'j1', kind: 'wish', name: 'Sunglasses', target: 100000, icon: 'gift', createdAt: 1 }],
  jarMoves: [{ id: 'm1', jarId: 'j1', amount: 60000, date: '2026-12-20', note: 'Added', createdAt: 2 }],
  friends: [{ id: 'f1', name: 'Riya', createdAt: 1 }],
};

describe('parseBackup', () => {
  it('reads a valid backup', () => {
    const b = parseBackup(JSON.stringify(sample));
    expect(b.trips).toHaveLength(2);
  });

  it('keeps your own categories', () => {
    expect(parseBackup(JSON.stringify(sample)).categories).toEqual(sample.categories);
  });

  it('still reads version 1 backups, which had no categories', () => {
    const v1 = { ...sample, version: 1, categories: undefined, subtypes: undefined };
    expect(parseBackup(JSON.stringify(v1)).categories).toEqual([]);
  });

  it('keeps types, and leaves them unset for older backups so they do not wipe this device', () => {
    expect(parseBackup(JSON.stringify(sample)).subtypes).toEqual(sample.subtypes);
    const v2 = { ...sample, version: 2, subtypes: undefined };
    expect(parseBackup(JSON.stringify(v2)).subtypes).toBeUndefined();
  });

  it('reads everyday spends that belong to no trip, plus money in and monthly rules', () => {
    const everyday = { ...sample, expenses: [...sample.expenses, { id: 'e2', amount: 100, category: 'food', date: '2026-12-20', note: '', createdAt: 3 }] };
    const b = parseBackup(JSON.stringify(everyday));
    expect(b.expenses).toHaveLength(2);
    expect(b.incomes).toHaveLength(1);
    expect(b.recurring).toHaveLength(1);
    expect(b.profile?.payday).toBe(5);
  });

  it('carries friends and IOUs that belong to no trip', () => {
    const withIou = { ...sample, ious: [...sample.ious, { id: 'i2', personId: 'f1', direction: 'owesMe', amount: 20000, reason: 'Lunch', category: 'food', date: '2026-12-20', payments: [], createdAt: 3 }] };
    const b = parseBackup(JSON.stringify(withIou));
    expect(b.friends?.[0].name).toBe('Riya');
    expect(b.ious).toHaveLength(2);
  });

  it('carries goals and the money in them', () => {
    const b = parseBackup(JSON.stringify(sample));
    expect(b.jars?.[0].name).toBe('Sunglasses');
    expect(b.jarMoves?.[0].amount).toBe(60000);
  });

  it('rejects a damaged monthly rule', () => {
    expect(() => parseBackup(JSON.stringify({ ...sample, recurring: [{ id: 'r', kind: 'sometimes' }] }))).toThrow(/damaged/);
  });

  it('tolerates whitespace around pasted text', () => {
    expect(() => parseBackup('\n  ' + JSON.stringify(sample) + '  \n')).not.toThrow();
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('hello')).toThrow(/isn't an ExpenseExpress backup/);
    expect(() => parseBackup('{"trips":[]}')).toThrow(/isn't an ExpenseExpress backup/);
  });

  it('rejects backups from a newer version', () => {
    expect(() => parseBackup(JSON.stringify({ ...sample, version: 99 }))).toThrow(/newer version/);
  });

  it('rejects damaged records', () => {
    const bad = { ...sample, expenses: [{ ...sample.expenses[0], amount: 'lots' }] };
    expect(() => parseBackup(JSON.stringify(bad))).toThrow(/damaged/);
  });

  it('rejects records whose trip is missing', () => {
    const orphan = { ...sample, expenses: [{ ...sample.expenses[0], tripId: 'zzz' }] };
    expect(() => parseBackup(JSON.stringify(orphan))).toThrow(/missing/);
  });
});

describe('planImport', () => {
  it('splits trips into new, updated and only-here', () => {
    const plan = planImport(sample, [
      { id: 'a', name: 'Goa' },
      { id: 'c', name: 'Phone-only trip' },
    ]);
    expect(plan.newTrips).toEqual(['Manali']);
    expect(plan.updatedTrips).toEqual(['Goa']);
    expect(plan.removedTrips).toEqual(['Phone-only trip']);
    expect(plan.expenses).toBe(1);
    expect(plan.ious).toBe(1);
    expect(plan.categories).toBe(1);
  });
});
