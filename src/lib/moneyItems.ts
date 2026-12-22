import type { Expense, Income } from '../db';

/** A spend or money in, so lists can mix both. */
export type MoneyItem = { type: 'out'; e: Expense } | { type: 'in'; i: Income };

export const itemDate = (m: MoneyItem) => (m.type === 'out' ? m.e.date : m.i.date);
export const itemCreated = (m: MoneyItem) => (m.type === 'out' ? m.e.createdAt : m.i.createdAt);
export const itemId = (m: MoneyItem) => (m.type === 'out' ? m.e.id : m.i.id);

/** Newest day first, newest entry first within a day. */
export function groupItemsByDay(items: MoneyItem[]): { date: string; items: MoneyItem[] }[] {
  const map = new Map<string, MoneyItem[]>();
  for (const m of items) {
    const d = itemDate(m);
    map.set(d, [...(map.get(d) ?? []), m]);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, list]) => ({ date, items: list.sort((a, b) => itemCreated(b) - itemCreated(a)) }));
}
