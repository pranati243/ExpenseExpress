/** A built-in category id, or the id of one you made (stored in the categories table). */
export type CategoryId = string;

export type BuiltinCategoryId = 'transport' | 'stay' | 'food' | 'activities' | 'shopping' | 'docs' | 'gear' | 'misc';

/** Everyday icons for your own categories, types and goals. */
export const GENERAL_ICONS = [
  'home',
  'basket',
  'coffee',
  'cake',
  'shirt',
  'scissors',
  'health',
  'dumbbell',
  'book',
  'gradcap',
  'laptop',
  'phone',
  'wifi',
  'bulb',
  'drop',
  'hammer',
  'film',
  'music',
  'game',
  'cricket',
  'camera',
  'gift',
  'heart',
  'star',
  'paw',
  'plant',
  'umbrella',
  'receipt',
  'bank',
  'briefcase',
  'card',
  'jar',
] as const;
/** Getting around: offered first for types inside Transport, tucked away elsewhere. */
export const TRANSPORT_ICONS = ['plane', 'train', 'bus', 'car', 'taxi', 'auto', 'bike', 'fuel', 'parking', 'boat'] as const;
export type PickableIcon = (typeof GENERAL_ICONS)[number] | (typeof TRANSPORT_ICONS)[number];
/** Icons used for money coming in. */
export type IncomeIconName = 'pouch' | 'bank' | 'briefcase' | 'refund';
export type IconName = BuiltinCategoryId | PickableIcon | IncomeIconName;

export interface Category {
  id: CategoryId;
  label: string;
  color: string;
  icon: IconName;
  custom?: boolean;
  /** Built-in only: you've renamed, recoloured or re-iconed it. */
  edited?: boolean;
  /** Removed from the pickers (past entries were moved elsewhere). */
  hidden?: boolean;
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

/** A kind of spend inside a category, e.g. Fuel inside Transport. Stored, so you can edit them all. */
export interface Subtype {
  id: string;
  categoryId: CategoryId;
  label: string;
  icon: IconName;
}

/** The types Transport starts with. Fixed ids so devices and backups agree on them. */
export const DEFAULT_SUBTYPES: Subtype[] = [
  { id: 'st-flight', categoryId: 'transport', label: 'Flights', icon: 'plane' },
  { id: 'st-train', categoryId: 'transport', label: 'Train', icon: 'train' },
  { id: 'st-bus', categoryId: 'transport', label: 'Bus', icon: 'bus' },
  { id: 'st-cab', categoryId: 'transport', label: 'Cab & auto', icon: 'auto' },
  { id: 'st-car-rental', categoryId: 'transport', label: 'Car rental', icon: 'car' },
  { id: 'st-bike-rental', categoryId: 'transport', label: 'Bike rental', icon: 'bike' },
  { id: 'st-fuel', categoryId: 'transport', label: 'Fuel', icon: 'fuel' },
  { id: 'st-tolls', categoryId: 'transport', label: 'Tolls & parking', icon: 'parking' },
  { id: 'st-ferry', categoryId: 'transport', label: 'Ferry', icon: 'boat' },
];

export const BUILTIN_IDS = new Set<string>(CATEGORIES.map((c) => c.id));

const builtinById = new Map(CATEGORIES.map((c) => [c.id, c]));
const MISC = builtinById.get('misc')!;

/** Looks a category up among the built-ins and the ones you made; unknown ids show as Misc. */
export function resolveCategory(id: CategoryId, custom: Category[] = []): Category {
  return builtinById.get(id) ?? custom.find((c) => c.id === id) ?? MISC;
}

interface StoredLike {
  id: string;
  label: string;
  color: string;
  icon: IconName;
  hidden?: boolean;
}

export interface MergedCategories {
  /** What the pickers show: built-ins (with your changes) then your own, removed ones left out. */
  visible: Category[];
  /** Built-ins you removed, so they can be brought back. */
  removed: Category[];
  /** Every category by id, removed ones included, for showing old entries. */
  byId: Map<string, Category>;
}

/** Combines the built-in categories with what's stored: your own categories and your changes to built-ins. */
export function mergeCategories(stored: StoredLike[]): MergedCategories {
  const overrides = new Map(stored.filter((s) => BUILTIN_IDS.has(s.id)).map((s) => [s.id, s]));
  const builtins = CATEGORIES.map((c): Category => {
    const o = overrides.get(c.id);
    if (!o) return c;
    const edited = o.label !== c.label || o.color !== c.color || o.icon !== c.icon;
    return { ...c, label: o.label, color: o.color, icon: o.icon, edited, hidden: Boolean(o.hidden) && c.id !== 'misc' };
  });
  const custom = stored.filter((s) => !BUILTIN_IDS.has(s.id)).map((s): Category => ({ id: s.id, label: s.label, color: s.color, icon: s.icon, custom: true, hidden: s.hidden }));
  const every = [...builtins, ...custom];
  return {
    visible: every.filter((c) => !c.hidden),
    removed: builtins.filter((c) => c.hidden),
    byId: new Map(every.map((c) => [c.id, c])),
  };
}
