import { db, newId, type StoredCategory } from '../db';
import { CATEGORIES, DEFAULT_SUBTYPES, type IconName } from './categories';

export async function addCategory(input: { label: string; color: string; icon: IconName }): Promise<string> {
  const id = `c-${newId()}`;
  await db.categories.add({ id, label: input.label.trim(), color: input.color, icon: input.icon, createdAt: Date.now() });
  return id;
}

export async function updateCategory(id: string, patch: Partial<Pick<StoredCategory, 'label' | 'color' | 'icon'>>): Promise<void> {
  const fields = { ...patch, ...(patch.label !== undefined ? { label: patch.label.trim() } : {}) };
  const builtin = CATEGORIES.find((c) => c.id === id);
  if (builtin) {
    // Built-ins live in code; your changes are stored as a row with the same id.
    const current = (await db.categories.get(id)) ?? { id, label: builtin.label, color: builtin.color, icon: builtin.icon, createdAt: 0 };
    await db.categories.put({ ...current, ...fields });
  } else {
    await db.categories.update(id, fields);
  }
}

/** Puts a built-in back to its original name, colour and icon. */
export async function resetBuiltin(id: string): Promise<void> {
  const row = await db.categories.get(id);
  if (!row) return;
  if (row.hidden) {
    const b = CATEGORIES.find((c) => c.id === id)!;
    await db.categories.put({ ...row, label: b.label, color: b.color, icon: b.icon });
  } else {
    await db.categories.delete(id);
  }
}

/** Brings back a built-in you removed. */
export async function restoreBuiltin(id: string): Promise<void> {
  await db.categories.update(id, { hidden: false });
}

/** How many spends, IOUs and autopays are filed under a category. */
export async function categoryUsage(id: string): Promise<number> {
  const [e, i, r] = await Promise.all([
    db.expenses.where('category').equals(id).count(),
    db.ious.where('category').equals(id).count(),
    db.recurring.filter((x) => x.category === id).count(),
  ]);
  return e + i + r;
}

/**
 * Removes a category. Everything filed under it (spends, IOUs, autopays) moves to `moveTo`.
 * Your own categories are deleted with their types; a built-in is hidden and can be brought back.
 */
export async function removeCategory(id: string, moveTo: string = 'misc'): Promise<void> {
  if (id === 'misc') return;
  await db.transaction('rw', [db.categories, db.expenses, db.ious, db.subtypes, db.recurring], async () => {
    await db.expenses.where('category').equals(id).modify((e) => {
      e.category = moveTo;
      delete e.subtypeId;
    });
    await db.ious.where('category').equals(id).modify({ category: moveTo });
    await db.recurring.filter((r) => r.category === id).modify((r) => {
      r.category = moveTo;
      delete r.subtypeId;
    });
    const builtin = CATEGORIES.find((c) => c.id === id);
    if (builtin) {
      const current = (await db.categories.get(id)) ?? { id, label: builtin.label, color: builtin.color, icon: builtin.icon, createdAt: 0 };
      await db.categories.put({ ...current, hidden: true });
    } else {
      await db.subtypes.where('categoryId').equals(id).delete();
      await db.categories.delete(id);
    }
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
