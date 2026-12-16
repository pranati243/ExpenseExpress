export type CategoryId =
  | 'transport'
  | 'stay'
  | 'food'
  | 'activities'
  | 'shopping'
  | 'docs'
  | 'gear'
  | 'misc';

export interface Category {
  id: CategoryId;
  label: string;
  color: string;
}

export const CATEGORIES: Category[] = [
  { id: 'transport', label: 'Transport', color: '#2F6F9F' },
  { id: 'stay', label: 'Stay', color: '#7A5BA6' },
  { id: 'food', label: 'Food', color: '#C8642E' },
  { id: 'activities', label: 'Activities', color: '#2E8A6E' },
  { id: 'shopping', label: 'Shopping', color: '#C04A6B' },
  { id: 'docs', label: 'Visa & Docs', color: '#5A6B7B' },
  { id: 'gear', label: 'Gear', color: '#8C6A2F' },
  { id: 'misc', label: 'Misc', color: '#8A8478' },
];

const byId = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: CategoryId): Category {
  return byId.get(id) ?? byId.get('misc')!;
}
