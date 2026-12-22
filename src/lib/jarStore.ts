import { db, newId, type Expense, type Jar, type JarMove } from '../db';
import type { CategoryId } from './categories';
import { todayISO } from './dates';

export async function addToJar(jarId: string, amount: number, note = '', periodStart?: string): Promise<string> {
  const id = newId();
  await db.jarMoves.add({ id, jarId, amount, date: todayISO(), note, periodStart, createdAt: Date.now() });
  return id;
}

/** Deletes a jar; its money simply goes back to being free to spend. */
export async function deleteJar(jarId: string): Promise<void> {
  await db.transaction('rw', db.jars, db.jarMoves, async () => {
    await db.jarMoves.where('jarId').equals(jarId).delete();
    await db.jars.delete(jarId);
  });
}

/**
 * Buys a wishlist item: logs the spend (kept out of monthly spending), empties the jar into it,
 * and marks the item bought. Anything above what was saved comes from free money.
 */
export async function buyFromJar(jar: Jar, price: number, category: CategoryId, saved: number): Promise<Expense> {
  return db.transaction('rw', [db.expenses, db.jarMoves, db.jars], async () => {
    const now = Date.now();
    const expense: Expense = {
      id: newId(),
      amount: price,
      category,
      date: todayISO(),
      note: jar.name,
      fromJarId: jar.id,
      createdAt: now,
    };
    await db.expenses.add(expense);
    const used = Math.min(saved, price);
    if (used > 0) await db.jarMoves.add({ id: newId(), jarId: jar.id, amount: -used, date: expense.date, note: 'Bought', expenseId: expense.id, createdAt: now });
    // Any extra saved beyond the price goes back to free money.
    if (saved > price) await db.jarMoves.add({ id: newId(), jarId: jar.id, amount: -(saved - price), date: expense.date, note: 'Left over, back to free money', createdAt: now });
    await db.jars.update(jar.id, { doneAt: now });
    return expense;
  });
}

/** The jar money a purchase used, including anything left over that went back to free money. */
export async function purchaseMoves(jarId: string, expenseId: string): Promise<JarMove[]> {
  const moves = await db.jarMoves.where('jarId').equals(jarId).toArray();
  return moves.filter((m) => m.expenseId === expenseId || m.note === 'Left over, back to free money');
}

/** Undoes a purchase: removes the spend and puts the money back in the jar. */
export async function undoBuy(jar: Jar, expenseId: string): Promise<void> {
  await db.transaction('rw', [db.expenses, db.jarMoves, db.jars], async () => {
    await db.expenses.delete(expenseId);
    const after = await purchaseMoves(jar.id, expenseId);
    await db.jarMoves.bulkDelete(after.map((m) => m.id));
    await db.jars.update(jar.id, { doneAt: undefined });
  });
}
