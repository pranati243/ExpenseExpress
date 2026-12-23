// Moving data between devices: everything goes into one JSON file that the other device imports.

import { db, type Expense, type Friend, type Income, type Iou, type Jar, type JarMove, type Profile, type Recurring, type StoredCategory, type StoredSubtype, type Trip } from '../db';
import { todayISO } from './dates';

export const BACKUP_KIND = 'expenseexpress-backup';
/** 1: trips, expenses, IOUs. 2: your own categories. 3: types inside categories. 4: everyday tracker (profile, money in, monthly rules). 5: goals (jars). 6: friends and everyday IOUs. 7: cash, and bills split by dish. */
export const BACKUP_VERSION = 7;

export interface Backup {
  kind: typeof BACKUP_KIND;
  version: number;
  exportedAt: string;
  trips: Trip[];
  expenses: Expense[];
  ious: Iou[];
  categories: StoredCategory[];
  /** Types inside categories (version 3+). Older backups have none, and importing them leaves this device's types alone. */
  subtypes?: StoredSubtype[];
  /** Version 4+: you, your money in, and monthly income/autopays. */
  profile?: Profile | null;
  incomes?: Income[];
  recurring?: Recurring[];
  /** Version 5+: wishlist items, piggy banks and the money moved into them. */
  jars?: Jar[];
  jarMoves?: JarMove[];
  /** Version 6+: friends for everyday splits and IOUs. */
  friends?: Friend[];
}

export async function buildBackup(): Promise<Backup> {
  const [trips, expenses, ious, categories, subtypes, profile, incomes, recurring, jars, jarMoves, friends] = await Promise.all([
    db.trips.toArray(),
    db.expenses.toArray(),
    db.ious.toArray(),
    db.categories.toArray(),
    db.subtypes.toArray(),
    db.profile.get('me'),
    db.incomes.toArray(),
    db.recurring.toArray(),
    db.jars.toArray(),
    db.jarMoves.toArray(),
    db.friends.toArray(),
  ]);
  return {
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    trips,
    expenses,
    ious,
    categories,
    subtypes,
    profile: profile ?? null,
    incomes,
    recurring,
    jars,
    jarMoves,
    friends,
  };
}

export function backupFileName(): string {
  return `expenseexpress-backup-${todayISO()}.json`;
}

export class BackupError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isDate = (v: unknown) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Older versions could save a trip with a blank date. Give it a usable one rather than reject the whole backup. */
function repairTrip(t: unknown, fallback: string): unknown {
  if (!isObj(t) || (isDate(t.startDate) && isDate(t.endDate))) return t;
  const day = isDate(t.startDate) ? t.startDate : isDate(t.endDate) ? t.endDate : fallback;
  return { ...t, startDate: isDate(t.startDate) ? t.startDate : day, endDate: isDate(t.endDate) ? t.endDate : day };
}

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
  return isObj(e) && isStr(e.id) && (e.tripId === undefined || isStr(e.tripId)) && isInt(e.amount) && isStr(e.category) && isDate(e.date);
}

function checkCategory(c: unknown): c is StoredCategory {
  return isObj(c) && isStr(c.id) && isStr(c.label) && isStr(c.color) && isStr(c.icon);
}

function checkSubtype(t: unknown): t is StoredSubtype {
  return isObj(t) && isStr(t.id) && isStr(t.categoryId) && isStr(t.label) && isStr(t.icon);
}

function checkIncome(i: unknown): i is Income {
  return isObj(i) && isStr(i.id) && isInt(i.amount) && isDate(i.date) && isStr(i.source);
}

function checkRecurring(r: unknown): r is Recurring {
  return isObj(r) && isStr(r.id) && (r.kind === 'in' || r.kind === 'out') && isInt(r.amount) && isInt(r.dayOfMonth) && isDate(r.startDate);
}

function checkJar(j: unknown): j is Jar {
  return isObj(j) && isStr(j.id) && (j.kind === 'wish' || j.kind === 'piggy') && isStr(j.name);
}

function checkJarMove(m: unknown): m is JarMove {
  return isObj(m) && isStr(m.id) && isStr(m.jarId) && isInt(m.amount) && isDate(m.date);
}

function checkProfile(p: unknown): p is Profile {
  return isObj(p) && p.id === 'me' && isStr(p.name) && isInt(p.startBalance) && isInt(p.payday) && (p.cash === undefined || (isObj(p.cash) && isInt(p.cash.start) && isInt(p.cash.since))) && (p.purse === undefined || (Array.isArray(p.purse) && p.purse.every((m) => isObj(m) && isStr(m.id) && isInt(m.amount) && isDate(m.date))));
}

function checkIou(i: unknown): i is Iou {
  return (
    isObj(i) &&
    isStr(i.id) &&
    (i.tripId === undefined || isStr(i.tripId)) &&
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
  const { expenses, ious } = raw;
  const exported = isStr(raw.exportedAt) ? raw.exportedAt.slice(0, 10) : '';
  const trips = Array.isArray(raw.trips) ? raw.trips.map((t) => repairTrip(t, isDate(exported) ? exported : todayISO())) : raw.trips;
  // Version 1 backups were made before you could add your own categories.
  const categories = raw.categories ?? [];
  if (!Array.isArray(trips) || !Array.isArray(expenses) || !Array.isArray(ious) || !Array.isArray(categories)) throw new BackupError('This backup is incomplete.');
  const subtypes = raw.subtypes;
  if (subtypes !== undefined && !Array.isArray(subtypes)) throw new BackupError('This backup is incomplete.');
  if (
    !trips.every(checkTrip) ||
    !expenses.every(checkExpense) ||
    !ious.every(checkIou) ||
    !categories.every(checkCategory) ||
    !(subtypes ?? []).every(checkSubtype) ||
    (raw.incomes !== undefined && (!Array.isArray(raw.incomes) || !raw.incomes.every(checkIncome))) ||
    (raw.recurring !== undefined && (!Array.isArray(raw.recurring) || !raw.recurring.every(checkRecurring))) ||
    (raw.profile != null && !checkProfile(raw.profile)) ||
    (raw.jars !== undefined && (!Array.isArray(raw.jars) || !raw.jars.every(checkJar))) ||
    (raw.jarMoves !== undefined && (!Array.isArray(raw.jarMoves) || !raw.jarMoves.every(checkJarMove))) ||
    (raw.friends !== undefined && (!Array.isArray(raw.friends) || !raw.friends.every((f) => isObj(f) && isStr(f.id) && isStr(f.name))))
  ) {
    throw new BackupError('Some records in this backup are damaged, so nothing was imported.');
  }

  const tripIds = new Set(trips.map((t) => t.id));
  if (expenses.some((e) => e.tripId !== undefined && !tripIds.has(e.tripId)) || ious.some((i) => i.tripId !== undefined && !tripIds.has(i.tripId))) {
    throw new BackupError('Some records in this backup belong to a trip that is missing from it.');
  }
  return { ...(raw as unknown as Backup), trips: trips as Trip[], categories: categories as StoredCategory[], subtypes: subtypes as StoredSubtype[] | undefined };
}

export interface ImportPlan {
  newTrips: string[];
  updatedTrips: string[];
  /** Trips on this device that a replace would delete. */
  removedTrips: string[];
  expenses: number;
  ious: number;
  categories: number;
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
    categories: backup.categories.length,
  };
}

export type ImportMode = 'merge' | 'replace';

/**
 * merge: each trip in the file replaces the same trip here (with all its expenses and IOUs);
 *        trips only on this device are left alone.
 * replace: this device ends up with exactly what's in the file.
 */
export async function applyImport(backup: Backup, mode: ImportMode): Promise<void> {
  await db.transaction('rw', [db.trips, db.expenses, db.ious, db.categories, db.subtypes, db.profile, db.incomes, db.recurring, db.jars, db.jarMoves, db.friends], async () => {
    const hasEveryday = backup.incomes !== undefined;
    if (mode === 'replace') {
      await Promise.all([db.trips.clear(), db.categories.clear()]);
      // Same for everyday spends and IOUs: a file from before they existed can't replace them.
      await (hasEveryday ? db.expenses.clear() : db.expenses.filter((e) => Boolean(e.tripId)).delete());
      await (backup.friends ? db.ious.clear() : db.ious.filter((i) => Boolean(i.tripId)).delete());
      // Only swap types and everyday data when the file has them; older backups keep this device's.
      if (backup.subtypes) await db.subtypes.clear();
      if (hasEveryday) await Promise.all([db.incomes.clear(), db.recurring.clear()]);
      if (backup.jars) await Promise.all([db.jars.clear(), db.jarMoves.clear()]);
      if (backup.friends) await db.friends.clear();
      if (backup.profile) await db.profile.put(backup.profile);
    } else {
      // A trip's records come over as a set, so anything deleted on the other device goes here too.
      const ids = backup.trips.map((t) => t.id);
      await db.expenses.where('tripId').anyOf(ids).delete();
      await db.ious.where('tripId').anyOf(ids).delete();
    }
    await db.trips.bulkPut(backup.trips);
    await db.expenses.bulkPut(backup.expenses);
    await db.ious.bulkPut(backup.ious);
    // Your own categories come along; same id means same category, so the file's name and colour win.
    await db.categories.bulkPut(backup.categories);
    if (backup.subtypes) await db.subtypes.bulkPut(backup.subtypes);
    if (backup.incomes) await db.incomes.bulkPut(backup.incomes);
    if (backup.recurring) await db.recurring.bulkPut(backup.recurring);
    if (backup.jars) await db.jars.bulkPut(backup.jars);
    if (backup.jarMoves) await db.jarMoves.bulkPut(backup.jarMoves);
    if (backup.friends) await db.friends.bulkPut(backup.friends);
    // Adding to a device that hasn't been set up yet: take the file's setup (name, balance, payday).
    if (mode === 'merge' && backup.profile && !(await db.profile.get('me'))) await db.profile.put(backup.profile);
  });
}
