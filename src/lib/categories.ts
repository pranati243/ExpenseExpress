/** A built-in category id, or the id of one you made (stored in the categories table). */
export type CategoryId = string;

export type BuiltinCategoryId = 'transport' | 'stay' | 'food' | 'activities' | 'shopping' | 'docs' | 'gear' | 'misc';

/** Icon names: the built-in ones plus the extra set offered for your own categories. */
export const EXTRA_ICONS = ['gift', 'health', 'camera', 'fuel', 'coffee', 'boat', 'phone', 'receipt'] as const;
export type IconName = BuiltinCategoryId | (typeof EXTRA_ICONS)[number];

export interface Category {
  id: CategoryId;
  label: string;
  color: string;
  icon: IconName;
  custom?: boolean;
}

export const CATEGORIES: Category[] = [
  { id: 'transport', label: 'Transport', color: '#2F6F9F', icon: 'transport' },
  { id: 'stay', label: 'Stay', color: '#7A5BA6', icon: 'stay' },
  { id: 'food', label: 'Food', color: '#C8642E', icon: 'food' },
  { id: 'activities', label: 'Activities', color: '#2E8A6E', icon: 'activities' },
  { id: 'shopping', label: 'Shopping', color: '#C04A6B', icon: 'shopping' },
  { id: 'docs', label: 'Visa & Docs', color: '#5A6B7B', icon: 'docs' },
  { id: 'gear', label: 'Gear', color: '#8C6A2F', icon: 'gear' },
  { id: 'misc', label: 'Misc', color: '#8A8478', icon: 'misc' },
];

/** Swatches offered for your own categories. */
export const CUSTOM_COLORS = ['#B5442E', '#2F6F9F', '#2E8A6E', '#7A5BA6', '#C04A6B', '#8C6A2F', '#1F6F6B', '#C8642E'];

export const BUILTIN_IDS = new Set<string>(CATEGORIES.map((c) => c.id));

const builtinById = new Map(CATEGORIES.map((c) => [c.id, c]));
const MISC = builtinById.get('misc')!;

/** Looks a category up among the built-ins and the ones you made; unknown ids show as Misc. */
export function resolveCategory(id: CategoryId, custom: Category[] = []): Category {
  return builtinById.get(id) ?? custom.find((c) => c.id === id) ?? MISC;
}
