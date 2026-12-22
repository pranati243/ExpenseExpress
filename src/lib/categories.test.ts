import { describe, expect, it } from 'vitest';
import { CATEGORIES, mergeCategories } from './categories';

describe('mergeCategories', () => {
  it('shows the built-ins as they are when nothing is stored', () => {
    const m = mergeCategories([]);
    expect(m.visible.map((c) => c.id)).toEqual(CATEGORIES.map((c) => c.id));
    expect(m.removed).toEqual([]);
  });

  it('applies your changes to a built-in and adds your own after them', () => {
    const m = mergeCategories([
      { id: 'food', label: 'Eating out', color: '#000000', icon: 'coffee' },
      { id: 'c-1', label: 'Gifts', color: '#B5442E', icon: 'gift' },
    ]);
    const food = m.byId.get('food')!;
    expect(food.label).toBe('Eating out');
    expect(food.edited).toBe(true);
    expect(m.visible.at(-1)?.label).toBe('Gifts');
  });

  it('hides a removed built-in from the pickers but still knows it', () => {
    const m = mergeCategories([{ id: 'docs', label: 'Visa & Docs', color: '#5A6B7B', icon: 'docs', hidden: true }]);
    expect(m.visible.some((c) => c.id === 'docs')).toBe(false);
    expect(m.removed.map((c) => c.id)).toEqual(['docs']);
    expect(m.byId.get('docs')?.label).toBe('Visa & Docs');
  });

  it('never hides Misc, which everything falls back to', () => {
    const m = mergeCategories([{ id: 'misc', label: 'Other', color: '#8A8478', icon: 'misc', hidden: true }]);
    expect(m.visible.some((c) => c.id === 'misc')).toBe(true);
    expect(m.byId.get('misc')?.label).toBe('Other');
  });
});
