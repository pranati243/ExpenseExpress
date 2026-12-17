import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useMemo } from 'react';
import { db } from '../db';
import { CATEGORIES, resolveCategory, type Category, type CategoryId } from './categories';

/** Built-in categories followed by your own, kept live from the database. */
export function useCategories() {
  const stored = useLiveQuery(() => db.categories.orderBy('createdAt').toArray(), []);
  const custom = useMemo<Category[]>(() => (stored ?? []).map((c) => ({ id: c.id, label: c.label, color: c.color, icon: c.icon, custom: true })), [stored]);
  const all = useMemo(() => [...CATEGORIES, ...custom], [custom]);
  const get = useCallback((id: CategoryId) => resolveCategory(id, custom), [custom]);
  return { all, custom, get, loaded: stored !== undefined };
}
