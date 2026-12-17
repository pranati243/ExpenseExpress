import { db, newId, type StoredCategory } from '../db';
import type { IconName } from './categories';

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

/** Deletes one of your categories; anything filed under it moves to Misc. */
export async function deleteCategory(id: string): Promise<void> {
  await db.transaction('rw', db.categories, db.expenses, db.ious, async () => {
    await db.expenses.where('category').equals(id).modify({ category: 'misc' });
    await db.ious.where('category').equals(id).modify({ category: 'misc' });
    await db.categories.delete(id);
  });
}
