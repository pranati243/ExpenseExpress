import { db, newId, type Income, type Profile, type PurseMove } from '../db';
import { todayISO } from './dates';

/** What's in the secret purse. Never part of your balance, free money, limits or wrap-ups. */
export const purseTotal = (profile: Pick<Profile, 'purse'>): number => (profile.purse ?? []).reduce((s, m) => s + m.amount, 0);

export type PurseLink = 'none' | 'bank' | 'cash';

/**
 * Puts money in the purse (+) or takes it out (−). With a link, the same amount leaves or joins
 * your bank or cash as a correction, so it never counts as spending or income.
 * Returns a way to undo it.
 */
export async function movePurse(amount: number, link: PurseLink, note = ''): Promise<() => Promise<void>> {
  const now = Date.now();
  const move: PurseMove = { id: newId(), amount, date: todayISO(), note, createdAt: now };
  // Worded so it doesn't give the purse away in your recent list.
  const other: Income | null =
    link === 'none' ? null : { id: newId(), amount: -amount, date: move.date, source: 'adjust', note: amount > 0 ? 'Moved aside' : 'Moved back', adjustment: true, ...(link === 'cash' ? { pocket: 'cash' as const } : {}), createdAt: now };
  await db.transaction('rw', db.profile, db.incomes, async () => {
    const p = await db.profile.get('me');
    if (!p) return;
    await db.profile.update('me', { purse: [...(p.purse ?? []), move] });
    if (other) await db.incomes.add(other);
  });
  return () =>
    db.transaction('rw', db.profile, db.incomes, async () => {
      const p = await db.profile.get('me');
      if (p) await db.profile.update('me', { purse: (p.purse ?? []).filter((m) => m.id !== move.id) });
      if (other) await db.incomes.delete(other.id);
    });
}
