import { motion } from 'motion/react';
import { useState } from 'react';
import { ICON_CHOICES, type IconName, type Subtype } from '../lib/categories';
import { addSubtype, deleteSubtype, subtypeUsage, updateSubtype } from '../lib/categoryStore';
import { ICON_LABEL } from '../lib/iconLabels';
import { CategoryIcon } from './icons';

/** Add a type to a category, or rename / re-icon / delete one. */
export default function SubtypeEditor({
  categoryId,
  subtype,
  taken,
  color,
  onDone,
  onCancel,
}: {
  categoryId: string;
  subtype?: Subtype;
  /** Type names already used in this category. */
  taken: string[];
  color: string;
  onDone: (id: string | null) => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(subtype?.label ?? '');
  const [icon, setIcon] = useState<IconName>(subtype?.icon ?? 'receipt');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<number | null>(null);

  async function save() {
    const name = label.trim();
    if (!name) return setError('Give it a name.');
    if (taken.some((t) => t.toLowerCase() === name.toLowerCase() && t.toLowerCase() !== subtype?.label.toLowerCase())) {
      return setError('This category already has a type with that name.');
    }
    if (subtype) {
      await updateSubtype(subtype.id, { label: name, icon });
      onDone(subtype.id);
    } else {
      onDone(await addSubtype({ categoryId, label: name, icon }));
    }
  }

  return (
    <motion.div className="cat-editor" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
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
            placeholder="e.g. Metro, Shikara, Toy train"
            aria-label="Type name"
            maxLength={22}
            autoComplete="off"
          />
        </div>

        <div className="icon-picks" role="radiogroup" aria-label="Icon">
          {ICON_CHOICES.map((name) => (
            <button type="button" key={name} role="radio" aria-checked={icon === name} aria-label={ICON_LABEL[name]} className="icon-pick" onClick={() => setIcon(name)}>
              <CategoryIcon icon={name} size={20} />
            </button>
          ))}
        </div>

        {error && <div className="error">{error}</div>}

        {deleting !== null ? (
          <div className="confirm">
            <p>
              Delete the "{subtype?.label}" type?
              {deleting > 0 ? ` ${deleting} ${deleting === 1 ? 'spend keeps' : 'spends keep'} the category, just without a type.` : ''}
            </p>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setDeleting(null)}>
                Keep
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: 'var(--stamp)', color: '#fff' }}
                onClick={async () => {
                  await deleteSubtype(subtype!.id);
                  onDone(null);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="cat-editor-actions">
            {subtype && (
              <button type="button" className="link-btn danger-link" onClick={async () => setDeleting(await subtypeUsage(subtype.id))}>
                Delete
              </button>
            )}
            <span style={{ flex: 1 }} />
            <button type="button" className="btn ghost small" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="btn small" onClick={save}>
              {subtype ? 'Save' : 'Add type'}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
