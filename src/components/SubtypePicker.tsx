import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import type { TravelMode } from '../db';
import type { IconName, Subtype } from '../lib/categories';
import { useCategories } from '../lib/useCategories';
import { CategoryIcon, PlusIcon } from './icons';
import SubtypeEditor from './SubtypeEditor';

/** Types that fit the trip's vehicle go first, so a train trip shows Train up front. */
const PREFERRED: Record<TravelMode, IconName[]> = {
  plane: ['plane', 'taxi', 'auto'],
  train: ['train', 'auto', 'taxi'],
  bus: ['bus', 'auto', 'taxi'],
  car: ['fuel', 'parking', 'car'],
};

function ordered(types: Subtype[], mode?: TravelMode): Subtype[] {
  const pref = PREFERRED[mode ?? 'plane'];
  const rank = (t: Subtype) => {
    const i = pref.indexOf(t.icon);
    return i === -1 ? pref.length : i;
  };
  return types.map((t, i) => ({ t, i })).sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i).map((x) => x.t);
}

/** Optional "type" chips under the category grid, e.g. Fuel or Train inside Transport. */
export default function SubtypePicker({
  categoryId,
  color,
  value,
  onChange,
  mode,
}: {
  categoryId: string;
  color: string;
  value?: string;
  onChange: (id: string | undefined) => void;
  mode?: TravelMode;
}) {
  const { subtypesOf } = useCategories();
  const [adding, setAdding] = useState(false);
  const types = ordered(subtypesOf(categoryId), mode);

  return (
    <div className="field">
      <span className="field-label">Type (optional)</span>
      <div className="chips">
        {types.map((t) => (
          <button
            type="button"
            key={t.id}
            className="chip"
            aria-pressed={value === t.id}
            onClick={() => onChange(value === t.id ? undefined : t.id)}
          >
            <CategoryIcon icon={t.icon} size={18} />
            {t.label}
          </button>
        ))}
        <button type="button" className="chip add-chip" aria-expanded={adding} onClick={() => setAdding((a) => !a)}>
          <PlusIcon size={16} />
          {types.length ? 'Add type' : 'Add a type'}
        </button>
      </div>
      <AnimatePresence>
        {adding && (
          <SubtypeEditor
            categoryId={categoryId}
            color={color}
            taken={types.map((t) => t.label)}
            onCancel={() => setAdding(false)}
            onDone={(id) => {
              setAdding(false);
              if (id) onChange(id);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
