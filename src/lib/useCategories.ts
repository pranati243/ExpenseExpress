import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useMemo } from 'react';
import { db } from '../db';
import { mergeCategories, resolveCategory, type Category, type CategoryId, type Subtype } from './categories';

/** Built-in categories (with your changes) followed by your own, plus every category's types, kept live. */
export function useCategories() {
  const stored = useLiveQuery(() => db.categories.orderBy('createdAt').toArray(), []);
  const storedTypes = useLiveQuery(() => db.subtypes.orderBy('createdAt').toArray(), []);
  const merged = useMemo(() => mergeCategories(stored ?? []), [stored]);
  const all = merged.visible;
  const custom = useMemo<Category[]>(() => all.filter((c) => c.custom), [all]);
  // Removed categories still resolve, so anything left pointing at them shows properly.
  const get = useCallback((id: CategoryId) => merged.byId.get(id) ?? resolveCategory(id), [merged]);
  const subtypes = useMemo<Subtype[]>(() => (storedTypes ?? []).map((t) => ({ id: t.id, categoryId: t.categoryId, label: t.label, icon: t.icon })), [storedTypes]);
  const subtypesOf = useCallback((categoryId: CategoryId) => subtypes.filter((t) => t.categoryId === categoryId), [subtypes]);
  const getSubtype = useCallback((id?: string) => (id ? subtypes.find((t) => t.id === id) : undefined), [subtypes]);
  return { all, custom, removed: merged.removed, get, subtypes, subtypesOf, getSubtype, loaded: stored !== undefined && storedTypes !== undefined };
}
