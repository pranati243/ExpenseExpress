import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { DEFAULT_SUBTYPES, type Category, type Subtype } from '../lib/categories';
import { restoreBuiltin, restoreDefaultSubtypes } from '../lib/categoryStore';
import { useCategories } from '../lib/useCategories';
import CategoryEditor from './CategoryEditor';
import { CategoryIcon, CloseIcon, PencilIcon, PlusIcon } from './icons';
import SubtypeEditor from './SubtypeEditor';

export default function CategoriesSheet({ onClose }: { onClose: () => void }) {
  const { all, removed, subtypesOf } = useCategories();
  const [open, setOpen] = useState<string | null>(null);
  const [addingCategory, setAddingCategory] = useState(false);

  return (
    <>
      <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        className="sheet"
        role="dialog"
        aria-label="Categories and types"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
      >
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>Categories</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon size={20} />
          </button>
        </div>
        <p className="hint" style={{ marginTop: -4 }}>
          Tap a category to rename, recolour or remove it, or to manage its types (like Fuel or Train inside Transport).
        </p>

        <div className="cat-list">
          {all.map((c) => (
            <CategoryRow key={c.id} category={c} types={subtypesOf(c.id)} open={open === c.id} onToggle={() => setOpen(open === c.id ? null : c.id)} allLabels={all.map((x) => x.label)} moveTargets={all} />
          ))}
        </div>

        <AnimatePresence>
          {addingCategory && (
            <CategoryEditor
              taken={all.map((c) => c.label)}
              onCancel={() => setAddingCategory(false)}
              onDone={(id) => {
                setAddingCategory(false);
                if (id) setOpen(id);
              }}
            />
          )}
        </AnimatePresence>
        {!addingCategory && (
          <button type="button" className="add-wallet" onClick={() => setAddingCategory(true)}>
            <PlusIcon size={18} /> New category
          </button>
        )}

        {removed.length > 0 && (
          <div className="field" style={{ marginTop: 18 }}>
            <span className="field-label">Removed</span>
            <div className="cat-list">
              {removed.map((c) => (
                <div key={c.id} className="cat-list-row removed">
                  <span className="cat-dot" style={{ '--c': c.color } as React.CSSProperties}>
                    <CategoryIcon icon={c.icon} size={18} />
                  </span>
                  <b>{c.label}</b>
                  <button type="button" className="link-btn" onClick={() => restoreBuiltin(c.id)}>
                    Bring back
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </>
  );
}

function CategoryRow({
  category,
  types,
  open,
  onToggle,
  allLabels,
  moveTargets,
}: {
  category: Category;
  types: Subtype[];
  open: boolean;
  onToggle: () => void;
  allLabels: string[];
  moveTargets: Category[];
}) {
  const [editingCategory, setEditingCategory] = useState(false);
  const [editingType, setEditingType] = useState<string | 'new' | null>(null);
  const missingDefaults = category.id === 'transport' ? DEFAULT_SUBTYPES.filter((d) => !types.some((t) => t.id === d.id)).length : 0;

  return (
    <div>
      <button type="button" className="cat-list-row" onClick={onToggle} aria-expanded={open}>
        <span className="cat-dot" style={{ '--c': category.color } as React.CSSProperties}>
          <CategoryIcon icon={category.icon} size={18} />
        </span>
        <b>{category.label}</b>
        <small className="type-count">{types.length ? `${types.length} type${types.length === 1 ? '' : 's'}` : 'No types'}</small>
        <span className={`chev ${open ? 'open' : ''}`} aria-hidden="true" />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="cat-panel" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            {!editingCategory && (
              <button type="button" className="link-btn" onClick={() => setEditingCategory(true)}>
                <PencilIcon size={14} /> {category.id === 'misc' ? 'Rename or recolour' : 'Rename, recolour or remove'} this category
              </button>
            )}
            <AnimatePresence>
              {editingCategory && (
                <CategoryEditor
                  category={category}
                  taken={allLabels}
                  moveTargets={moveTargets}
                  onCancel={() => setEditingCategory(false)}
                  onDone={() => setEditingCategory(false)}
                />
              )}
            </AnimatePresence>

            <div className="type-list">
              {types.map((t) => (
                <div key={t.id}>
                  <button type="button" className="type-row" onClick={() => setEditingType(editingType === t.id ? null : t.id)} aria-expanded={editingType === t.id}>
                    <CategoryIcon icon={t.icon} size={18} />
                    <span>{t.label}</span>
                    <PencilIcon size={14} />
                  </button>
                  <AnimatePresence>
                    {editingType === t.id && (
                      <SubtypeEditor
                        categoryId={category.id}
                        subtype={t}
                        color={category.color}
                        taken={types.map((x) => x.label)}
                        onCancel={() => setEditingType(null)}
                        onDone={() => setEditingType(null)}
                      />
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>

            <AnimatePresence>
              {editingType === 'new' && (
                <SubtypeEditor
                  categoryId={category.id}
                  color={category.color}
                  taken={types.map((x) => x.label)}
                  onCancel={() => setEditingType(null)}
                  onDone={() => setEditingType(null)}
                />
              )}
            </AnimatePresence>
            {editingType !== 'new' && (
              <div className="panel-actions">
                <button type="button" className="chip add-chip" onClick={() => setEditingType('new')}>
                  <PlusIcon size={16} /> Add type
                </button>
                {missingDefaults > 0 && (
                  <button type="button" className="link-btn" onClick={() => restoreDefaultSubtypes()}>
                    Bring back {missingDefaults} starter type{missingDefaults === 1 ? '' : 's'}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
