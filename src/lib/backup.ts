// Moving data between devices: everything goes into one JSON file that the other device imports.

import { db, type Expense, type Iou, type Trip } from '../db';
import { todayISO } from './dates';

export const BACKUP_KIND = 'expenseexpress-backup';
export const BACKUP_VERSION = 1;

export interface Backup {
  kind: typeof BACKUP_KIND;
  version: number;
  exportedAt: string;
  trips: Trip[];
  expenses: Expense[];
  ious: Iou[];
}

export async function buildBackup(): Promise<Backup> {
  const [trips, expenses, ious] = await Promise.all([db.trips.toArray(), db.expenses.toArray(), db.ious.toArray()]);
  return { kind: BACKUP_KIND, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), trips, expenses, ious };
}

export function backupFileName(): string {
  return `expenseexpress-backup-${todayISO()}.json`;
}

export class BackupError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isDate = (v: unknown) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);

function checkTrip(t: unknown): t is Trip {
  return (
    isObj(t) &&
    isStr(t.id) &&
    isStr(t.name) &&
    isDate(t.startDate) &&
    isDate(t.endDate) &&
    isInt(t.budget) &&
    Array.isArray(t.wallets) &&
    Array.isArray(t.people)
  );
}

function checkExpense(e: unknown): e is Expense {
  return isObj(e) && isStr(e.id) && isStr(e.tripId) && isInt(e.amount) && isStr(e.category) && isDate(e.date);
}

function checkIou(i: unknown): i is Iou {
  return (
    isObj(i) &&
    isStr(i.id) &&
    isStr(i.tripId) &&
    isStr(i.personId) &&
    (i.direction === 'iOwe' || i.direction === 'owesMe') &&
    isInt(i.amount) &&
    Array.isArray(i.payments)
  );
}

/** Reads a backup file's text. Throws BackupError with a plain-language reason when it isn't one. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text.trim());
  } catch {
    throw new BackupError("That isn't an ExpenseExpress backup. Pick the .json file you exported.");
  }
  if (!isObj(raw) || raw.kind !== BACKUP_KIND) throw new BackupError("That isn't an ExpenseExpress backup. Pick the .json file you exported.");
  if (!isInt(raw.version) || raw.version > BACKUP_VERSION) throw new BackupError('This backup is from a newer version of the app. Reload the app and try again.');
  const { trips, expenses, ious } = raw;
  if (!Array.isArray(trips) || !Array.isArray(expenses) || !Array.isArray(ious)) throw new BackupError('This backup is incomplete.');
  if (!trips.every(checkTrip) || !expenses.every(checkExpense) || !ious.every(checkIou)) throw new BackupError('Some records in this backup are damaged, so nothing was imported.');

  const tripIds = new Set(trips.map((t) => t.id));
  if (expenses.some((e) => !tripIds.has(e.tripId)) || ious.some((i) => !tripIds.has(i.tripId))) {
    throw new BackupError('Some records in this backup belong to a trip that is missing from it.');
  }
  return raw as unknown as Backup;
}

export interface ImportPlan {
  newTrips: string[];
  updatedTrips: string[];
  /** Trips on this device that a replace would delete. */
  removedTrips: string[];
  expenses: number;
  ious: number;
}

/** What an import would do, worked out against the trips already on this device. */
export function planImport(backup: Backup, existingTrips: Pick<Trip, 'id' | 'name'>[]): ImportPlan {
  const here = new Set(existingTrips.map((t) => t.id));
  const incoming = new Set(backup.trips.map((t) => t.id));
  return {
    newTrips: backup.trips.filter((t) => !here.has(t.id)).map((t) => t.name),
    updatedTrips: backup.trips.filter((t) => here.has(t.id)).map((t) => t.name),
    removedTrips: existingTrips.filter((t) => !incoming.has(t.id)).map((t) => t.name),
    expenses: backup.expenses.length,
    ious: backup.ious.length,
  };
}

export type ImportMode = 'merge' | 'replace';

/**
 * merge: each trip in the file replaces the same trip here (with all its expenses and IOUs);
 *        trips only on this device are left alone.
 * replace: this device ends up with exactly what's in the file.
 */
export async function applyImport(backup: Backup, mode: ImportMode): Promise<void> {
  await db.transaction('rw', db.trips, db.expenses, db.ious, async () => {
    if (mode === 'replace') {
      await Promise.all([db.trips.clear(), db.expenses.clear(), db.ious.clear()]);
    } else {
      // A trip's records come over as a set, so anything deleted on the other device goes here too.
      const ids = backup.trips.map((t) => t.id);
      await db.expenses.where('tripId').anyOf(ids).delete();
      await db.ious.where('tripId').anyOf(ids).delete();
    }
    await db.trips.bulkPut(backup.trips);
    await db.expenses.bulkPut(backup.expenses);
    await db.ious.bulkPut(backup.ious);
  });
}
