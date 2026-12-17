import { motion } from 'motion/react';
import { useState } from 'react';
import { CUSTOM_COLORS, EXTRA_ICONS, type Category, type IconName } from '../lib/categories';
import { addCategory, categoryUsage, deleteCategory, updateCategory } from '../lib/categoryStore';
import { CategoryIcon } from './icons';

const ICON_LABEL: Record<(typeof EXTRA_ICONS)[number], string> = {
  gift: 'Gift',
  health: 'Health',
  camera: 'Camera',
  fuel: 'Fuel',
  coffee: 'Coffee',
  boat: 'Boat',
  phone: 'Phone',
  receipt: 'Receipt',
};

/** Make a new category, or edit/delete one you made. */
export default function CategoryEditor({
  category,
  taken,
  onDone,
  onCancel,
}: {
  category?: Category;
  /** Labels already in use, to avoid two categories with the same name. */
  taken: string[];
  onDone: (id: string | null) => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(category?.label ?? '');
  const [icon, setIcon] = useState<IconName>(category?.icon ?? 'gift');
  const [color, setColor] = useState(category?.color ?? CUSTOM_COLORS[0]);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<number | null>(null);

  async function save() {
    const name = label.trim();
    if (!name) return setError('Give it a name.');
    if (taken.some((t) => t.toLowerCase() === name.toLowerCase() && t.toLowerCase() !== category?.label.toLowerCase())) {
      return setError('There is already a category with that name.');
    }
    if (category) {
      await updateCategory(category.id, { label: name, icon, color });
      onDone(category.id);
    } else {
      onDone(await addCategory({ label: name, icon, color }));
    }
  }

  async function askDelete() {
    if (!category) return;
    setDeleting(await categoryUsage(category.id));
  }

  async function confirmDelete() {
    if (!category) return;
    await deleteCategory(category.id);
    onDone(null);
  }

  return (
    <motion.div className="cat-editor" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ overflow: 'hidden' }}>
      <div className="cat-editor-inner">
        <div className="cat-editor-row">
          <span className="cat-dot big" style={{ '--c': color } as React.CSSProperties}>
            <CategoryIcon icon={icon} size={22} />
          </span>
          <input
            className="input"
            value={label}
            onChange={(e) => {
              setLabel(e.target.value);
              setError('');
            }}
            placeholder="e.g. Gifts, Medicine, Tips"
            aria-label="Category name"
            maxLength={20}
            autoComplete="off"
          />
        </div>

        <div className="icon-picks" role="radiogroup" aria-label="Icon">
          {EXTRA_ICONS.map((name) => (
            <button
              type="button"
              key={name}
              role="radio"
              aria-checked={icon === name}
              aria-label={ICON_LABEL[name]}
              className="icon-pick"
              onClick={() => setIcon(name)}
            >
              <CategoryIcon icon={name} size={20} />
            </button>
          ))}
        </div>

        <div className="swatches" role="radiogroup" aria-label="Colour">
          {CUSTOM_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              role="radio"
              aria-checked={color === c}
              aria-label={`Colour ${c}`}
              className="swatch-pick"
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>

        {error && <div className="error">{error}</div>}

        {deleting !== null ? (
          <div className="confirm">
            <p>
              Delete "{category?.label}"?
              {deleting > 0 ? ` ${deleting} ${deleting === 1 ? 'entry moves' : 'entries move'} to Misc.` : ''}
            </p>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setDeleting(null)}>
                Keep
              </button>
              <button type="button" className="btn" style={{ background: 'var(--stamp)', color: '#fff' }} onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="cat-editor-actions">
            {category && (
              <button type="button" className="link-btn danger-link" onClick={askDelete}>
                Delete
              </button>
            )}
            <span style={{ flex: 1 }} />
            <button type="button" className="btn ghost small" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="btn small" onClick={save}>
              {category ? 'Save' : 'Add category'}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
