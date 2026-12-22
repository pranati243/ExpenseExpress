// Jars: wishlist items and piggy banks. Their money stays in your one account, just set aside.

import type { Expense, Jar, JarMove, Trip } from '../db';
import { daysBetween, fromISO, todayISO } from './dates';

/** How much of each jar has been used up by trips it pays for. */
export function tripUseByJar(trips: Trip[], expenses: Expense[]): Map<string, number> {
  const jarOfTrip = new Map(trips.filter((t) => t.fundJarId).map((t) => [t.id, t.fundJarId!]));
  const used = new Map<string, number>();
  for (const e of expenses) {
    const jarId = e.tripId ? jarOfTrip.get(e.tripId) : undefined;
    if (jarId) used.set(jarId, (used.get(jarId) ?? 0) + (e.paid ?? e.amount));
  }
  return used;
}

/**
 * What's in each jar now. Goes through money in, money out and trip spends in the order they
 * were logged: a trip uses what its jar holds at the time and the rest comes from free money,
 * so money added later isn't swallowed by a trip that already overspent.
 */
export function jarMoney(moves: JarMove[], trips: Trip[], expenses: Expense[], today = todayISO()): Map<string, number> {
  const jarOfTrip = new Map(trips.filter((t) => t.fundJarId).map((t) => [t.id, t.fundJarId!]));
  const events = moves.map((m) => ({ jarId: m.jarId, change: m.amount, at: m.createdAt }));
  for (const e of expenses) {
    const jarId = e.tripId ? jarOfTrip.get(e.tripId) : undefined;
    // Spends dated ahead leave the jar on their day, like they leave your balance.
    if (jarId && e.date <= today) events.push({ jarId, change: -(e.paid ?? e.amount), at: e.createdAt });
  }
  events.sort((a, b) => a.at - b.at);
  const out = new Map<string, number>();
  for (const { jarId, change } of events) out.set(jarId, Math.max(0, (out.get(jarId) ?? 0) + change));
  return out;
}

/** Total set aside in jars that are still open. */
export function totalInJars(jars: Jar[], balances: Map<string, number>): number {
  return jars.filter((j) => !j.doneAt).reduce((s, j) => s + Math.max(0, balances.get(j.id) ?? 0), 0);
}

/** How much more a jar needs to reach its price or goal; null when it has no target. */
export function stillNeeded(jar: Jar, balance: number): number | null {
  return jar.target ? Math.max(0, jar.target - balance) : null;
}

/** For a piggy bank with a date: what to put in each month to get there. */
export function perMonthToReach(jar: Jar, balance: number, today: string): number | null {
  if (!jar.target || !jar.targetDate || jar.targetDate <= today) return null;
  const need = Math.max(0, jar.target - balance);
  const months = Math.max(1, Math.ceil(daysBetween(today, jar.targetDate) / 30.44));
  return Math.ceil(need / months / 100) * 100;
}

export function monthsLabel(targetDate: string): string {
  return fromISO(targetDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

/**
 * Suggests how to split an amount you saved: wishlist items first (oldest first) up to their
 * price, then piggy banks with a monthly pace, then the rest shared evenly between piggy banks.
 */
export function suggestSplit(amount: number, jars: Jar[], balances: Map<string, number>, today: string): Map<string, number> {
  const out = new Map<string, number>();
  let left = Math.max(0, amount);
  const open = jars.filter((j) => !j.doneAt).sort((a, b) => a.createdAt - b.createdAt);
  const give = (id: string, n: number) => {
    const x = Math.min(left, Math.max(0, n));
    if (x <= 0) return;
    out.set(id, (out.get(id) ?? 0) + x);
    left -= x;
  };
  for (const j of open.filter((j) => j.kind === 'wish')) give(j.id, stillNeeded(j, balances.get(j.id) ?? 0) ?? 0);
  const piggies = open.filter((j) => j.kind === 'piggy');
  for (const j of piggies) give(j.id, perMonthToReach(j, balances.get(j.id) ?? 0, today) ?? 0);
  const roomy = piggies.filter((j) => {
    const need = stillNeeded(j, (balances.get(j.id) ?? 0) + (out.get(j.id) ?? 0));
    return need === null || need > 0;
  });
  if (left > 0 && roomy.length) {
    // Whole rupees each; any paise left go to the first.
    const each = Math.floor(left / roomy.length / 100) * 100;
    const firstExtra = left - each * roomy.length;
    roomy.forEach((j, i) => {
      const cap = stillNeeded(j, (balances.get(j.id) ?? 0) + (out.get(j.id) ?? 0));
      give(j.id, Math.min(cap ?? Infinity, each + (i === 0 ? firstExtra : 0)));
    });
  }
  return out;
}
