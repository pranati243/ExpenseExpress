import { db, newId, type Income } from '../db';
import { todayISO } from './dates';

/** Starts tracking cash. When it was already part of your balance, that much moves out of the bank side. */
export async function startCash(amount: number, alreadyCounted: boolean): Promise<void> {
  await db.transaction('rw', db.profile, async () => {
    const p = await db.profile.get('me');
    if (!p || p.cash) return;
    await db.profile.put({ ...p, startBalance: alreadyCounted ? p.startBalance - amount : p.startBalance, cash: { start: amount, since: Date.now() } });
  });
}

/** Cash taken out of the bank, or put back in. Never income or spending. */
export async function moveCash(transfer: NonNullable<Income['transfer']>, amount: number): Promise<string> {
  const id = newId();
  await db.incomes.add({ id, amount, date: todayISO(), source: 'transfer', note: transfer === 'toCash' ? 'Took out cash' : 'Put cash in the bank', transfer, adjustment: true, createdAt: Date.now() });
  return id;
}

/** Corrects cash to what you counted. */
export async function setCash(target: number, current: number): Promise<void> {
  if (target === current) return;
  await db.incomes.add({ id: newId(), amount: target - current, date: todayISO(), source: 'adjust', note: 'Cash counted', pocket: 'cash', adjustment: true, createdAt: Date.now() });
}
