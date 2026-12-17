import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import type { CategoryId } from '../lib/categories';
import { useCategories } from '../lib/useCategories';
import CategoryEditor from './CategoryEditor';
import { CategoryIcon, PlusIcon } from './icons';

/** The category grid used by the expense and IOU sheets, with a "New" tile to make your own. */
export default function CategoryPicker({ value, onChange }: { value: CategoryId; onChange: (id: CategoryId) => void }) {
  const { all } = useCategories();
  const [adding, setAdding] = useState(false);

  return (
    <>
      <div className="cat-grid">
        {all.map((c) => (
          <button
            type="button"
            key={c.id}
            className="cat-tile"
            style={{ '--c': c.color } as React.CSSProperties}
            aria-pressed={value === c.id}
            onClick={() => onChange(c.id)}
          >
            <span className="cat-dot">
              <CategoryIcon icon={c.icon} size={20} />
            </span>
            {c.label}
          </button>
        ))}
        <button type="button" className="cat-tile new" aria-expanded={adding} onClick={() => setAdding((a) => !a)}>
          <span className="cat-dot">
            <PlusIcon size={20} />
          </span>
          New
        </button>
      </div>
      <AnimatePresence>
        {adding && (
          <CategoryEditor
            taken={all.map((c) => c.label)}
            onCancel={() => setAdding(false)}
            onDone={(id) => {
              setAdding(false);
              if (id) onChange(id);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
