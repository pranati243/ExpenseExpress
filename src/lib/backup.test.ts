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
  version: 1,
  exportedAt: '2026-12-17T10:00:00.000Z',
  trips: [trip('a', 'Goa'), trip('b', 'Manali')],
  expenses: [{ id: 'e1', tripId: 'a', amount: 5000, category: 'food', date: '2026-12-15', note: '', createdAt: 1 }],
  ious: [{ id: 'i1', tripId: 'b', personId: 'p', direction: 'owesMe', amount: 100, reason: '', category: 'food', date: '2026-12-15', payments: [], createdAt: 1 }],
};

describe('parseBackup', () => {
  it('reads a valid backup', () => {
    const b = parseBackup(JSON.stringify(sample));
    expect(b.trips).toHaveLength(2);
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
  });
});
