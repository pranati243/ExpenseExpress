import { db, newId, type StoredCategory } from '../db';
import { DEFAULT_SUBTYPES, type IconName } from './categories';

export async function addCategory(input: { label: string; color: string; icon: IconName }): Promise<string> {
  const id = `c-${newId()}`;
  await db.categories.add({ id, label: input.label.trim(), color: input.color, icon: input.icon, createdAt: Date.now() });
  return id;
}

export async function updateCategory(id: string, patch: Partial<Pick<StoredCategory, 'label' | 'color' | 'icon'>>): Promise<void> {
  await db.categories.update(id, { ...patch, ...(patch.label !== undefined ? { label: patch.label.trim() } : {}) });
}

/** How many spends and IOUs are filed under a category. */
export async function categoryUsage(id: string): Promise<number> {
  const [e, i] = await Promise.all([db.expenses.where('category').equals(id).count(), db.ious.where('category').equals(id).count()]);
  return e + i;
}

/** Deletes one of your categories and its types; anything filed under it moves to Misc. */
export async function deleteCategory(id: string): Promise<void> {
  await db.transaction('rw', [db.categories, db.expenses, db.ious, db.subtypes], async () => {
    await db.expenses.where('category').equals(id).modify((e) => {
      e.category = 'misc';
      delete e.subtypeId;
    });
    await db.ious.where('category').equals(id).modify({ category: 'misc' });
    await db.subtypes.where('categoryId').equals(id).delete();
    await db.categories.delete(id);
  });
}

/* ---------- Types inside a category ---------- */

export async function addSubtype(input: { categoryId: string; label: string; icon: IconName }): Promise<string> {
  const id = `st-${newId()}`;
  await db.subtypes.add({ id, categoryId: input.categoryId, label: input.label.trim(), icon: input.icon, createdAt: Date.now() });
  return id;
}

export async function updateSubtype(id: string, patch: { label?: string; icon?: IconName }): Promise<void> {
  await db.subtypes.update(id, { ...patch, ...(patch.label !== undefined ? { label: patch.label.trim() } : {}) });
}

export async function subtypeUsage(id: string): Promise<number> {
  return db.expenses.where('subtypeId').equals(id).count();
}

/** Deletes a type; its spends stay in the category, just without a type. */
export async function deleteSubtype(id: string): Promise<void> {
  await db.transaction('rw', db.subtypes, db.expenses, async () => {
    await db.expenses.where('subtypeId').equals(id).modify((e) => {
      delete e.subtypeId;
    });
    await db.subtypes.delete(id);
  });
}

/** Puts back any of the Transport starter types you deleted. */
export async function restoreDefaultSubtypes(): Promise<number> {
  const have = new Set((await db.subtypes.toArray()).map((t) => t.id));
  const missing = DEFAULT_SUBTYPES.filter((t) => !have.has(t.id));
  await db.subtypes.bulkAdd(missing.map((t, i) => ({ ...t, createdAt: Date.now() + i })));
  return missing.length;
}
