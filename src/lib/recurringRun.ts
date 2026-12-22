import { db, type Recurring } from '../db';
import { addDaysISO, todayISO } from './dates';
import { dueDates } from './recurring';

export interface CreatedEntry {
  kind: Recurring['kind'];
  label: string;
  amount: number;
  date: string;
}

/**
 * Adds every income and autopay that has come due since it last ran (catching up if the app
 * wasn't opened for a while). Each entry's id is rule@date, so running twice never doubles up.
 */
export async function runRecurring(today = todayISO()): Promise<CreatedEntry[]> {
  const created: CreatedEntry[] = [];
  await db.transaction('rw', db.recurring, db.incomes, db.expenses, async () => {
    const rules = await db.recurring.toArray();
    for (const r of rules) {
      const after = r.lastRunDate ?? addDaysISO(r.startDate, -1);
      if (after >= today) continue;
      // A paused rule skips the dates it missed, so resuming doesn't add a pile of old entries.
      const dates = r.paused ? [] : dueDates(r, after, today);
      for (const date of dates) {
        const id = `${r.id}@${date}`;
        const createdAt = Date.now();
        if (r.kind === 'in') {
          await db.incomes.put({ id, amount: r.amount, date, source: r.source ?? 'other', note: r.label, recurringId: r.id, createdAt });
        } else {
          await db.expenses.put({
            id,
            amount: r.amount,
            category: r.category ?? 'misc',
            subtypeId: r.subtypeId,
            method: r.method,
            date,
            note: r.label,
            recurringId: r.id,
            createdAt,
          });
        }
        created.push({ kind: r.kind, label: r.label, amount: r.amount, date });
      }
      await db.recurring.update(r.id, { lastRunDate: today });
    }
  });
  return created;
}
