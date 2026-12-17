import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useMemo } from 'react';
import { db } from '../db';
import { CATEGORIES, resolveCategory, type Category, type CategoryId, type Subtype } from './categories';

/** Built-in categories followed by your own, plus every category's types, kept live from the database. */
export function useCategories() {
  const stored = useLiveQuery(() => db.categories.orderBy('createdAt').toArray(), []);
  const storedTypes = useLiveQuery(() => db.subtypes.orderBy('createdAt').toArray(), []);
  const custom = useMemo<Category[]>(() => (stored ?? []).map((c) => ({ id: c.id, label: c.label, color: c.color, icon: c.icon, custom: true })), [stored]);
  const all = useMemo(() => [...CATEGORIES, ...custom], [custom]);
  const get = useCallback((id: CategoryId) => resolveCategory(id, custom), [custom]);
  const subtypes = useMemo<Subtype[]>(() => (storedTypes ?? []).map((t) => ({ id: t.id, categoryId: t.categoryId, label: t.label, icon: t.icon })), [storedTypes]);
  const subtypesOf = useCallback((categoryId: CategoryId) => subtypes.filter((t) => t.categoryId === categoryId), [subtypes]);
  const getSubtype = useCallback((id?: string) => (id ? subtypes.find((t) => t.id === id) : undefined), [subtypes]);
  return { all, custom, get, subtypes, subtypesOf, getSubtype, loaded: stored !== undefined && storedTypes !== undefined };
}
