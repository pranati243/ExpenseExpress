import { motion } from 'motion/react';
import { useState } from 'react';
import { CUSTOM_COLORS, ICON_CHOICES, type Category, type IconName } from '../lib/categories';
import { ICON_LABEL } from '../lib/iconLabels';
import { addCategory, categoryUsage, removeCategory, resetBuiltin, updateCategory } from '../lib/categoryStore';
import { CategoryIcon } from './icons';


/** Make a new category, or rename / recolour / re-icon / remove any category, built-in ones included. */
export default function CategoryEditor({
  category,
  taken,
  moveTargets = [],
  onDone,
  onCancel,
}: {
  category?: Category;
  /** Labels already in use, to avoid two categories with the same name. */
  taken: string[];
  /** Where entries can go when this category is removed. */
  moveTargets?: Category[];
  onDone: (id: string | null) => void;
  onCancel: () => void;
}) {
  const isBuiltin = Boolean(category && !category.custom);
  // Keep a built-in's own icon and colour on offer alongside the usual choices.
  const iconChoices: IconName[] = category && !(ICON_CHOICES as readonly string[]).includes(category.icon) ? [category.icon, ...ICON_CHOICES] : [...ICON_CHOICES];
  const colorChoices = category && !CUSTOM_COLORS.includes(category.color) ? [category.color, ...CUSTOM_COLORS] : CUSTOM_COLORS;
  const [moveTo, setMoveTo] = useState('misc');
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
    await removeCategory(category.id, moveTo);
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
          {iconChoices.map((name) => (
            <button
              type="button"
              key={name}
              role="radio"
              aria-checked={icon === name}
              aria-label={(ICON_LABEL as Record<string, string>)[name] ?? `${category?.label} icon`}
              className="icon-pick"
              onClick={() => setIcon(name)}
            >
              <CategoryIcon icon={name} size={20} />
            </button>
          ))}
        </div>

        <div className="swatches" role="radiogroup" aria-label="Colour">
          {colorChoices.map((c) => (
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
              Remove "{category?.label}"?{' '}
              {isBuiltin ? 'You can bring it back later from the bottom of this list.' : 'Its types are deleted too.'}
            </p>
            {deleting > 0 && (
              <label className="field">
                <span>
                  Move its {deleting} {deleting === 1 ? 'entry' : 'entries'} to
                </span>
                <select className="input" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                  {moveTargets
                    .filter((c) => c.id !== category?.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setDeleting(null)}>
                Keep
              </button>
              <button type="button" className="btn" style={{ background: 'var(--stamp)', color: '#fff' }} onClick={confirmDelete}>
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="cat-editor-actions">
            {category && category.id !== 'misc' && (
              <button type="button" className="link-btn danger-link" onClick={askDelete}>
                Remove
              </button>
            )}
            {isBuiltin && category?.edited && (
              <button
                type="button"
                className="link-btn"
                onClick={async () => {
                  await resetBuiltin(category.id);
                  onDone(category.id);
                }}
              >
                Reset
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
