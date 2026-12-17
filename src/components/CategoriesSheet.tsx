import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { CATEGORIES } from '../lib/categories';
import { useCategories } from '../lib/useCategories';
import CategoryEditor from './CategoryEditor';
import { CategoryIcon, CloseIcon, PencilIcon, PlusIcon } from './icons';

export default function CategoriesSheet({ onClose }: { onClose: () => void }) {
  const { all, custom } = useCategories();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const taken = all.map((c) => c.label);

  return (
    <>
      <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        className="sheet"
        role="dialog"
        aria-label="Categories"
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

        <div className="form">
          <div className="field">
            <span className="field-label">Yours</span>
            {custom.length === 0 && editing !== 'new' && <div className="hint">None yet. Make one here, or from "New" when you log a spend.</div>}
            <div className="cat-list">
              {custom.map((c) => (
                <div key={c.id}>
                  <button type="button" className="cat-list-row" onClick={() => setEditing(editing === c.id ? null : c.id)} aria-expanded={editing === c.id}>
                    <span className="cat-dot" style={{ '--c': c.color } as React.CSSProperties}>
                      <CategoryIcon icon={c.icon} size={18} />
                    </span>
                    <b>{c.label}</b>
                    <PencilIcon size={16} />
                  </button>
                  <AnimatePresence>
                    {editing === c.id && <CategoryEditor category={c} taken={taken} onCancel={() => setEditing(null)} onDone={() => setEditing(null)} />}
                  </AnimatePresence>
                </div>
              ))}
            </div>
            <AnimatePresence>
              {editing === 'new' && <CategoryEditor taken={taken} onCancel={() => setEditing(null)} onDone={() => setEditing(null)} />}
            </AnimatePresence>
            {editing !== 'new' && (
              <button type="button" className="add-wallet" onClick={() => setEditing('new')}>
                <PlusIcon size={18} /> New category
              </button>
            )}
          </div>

          <div className="field">
            <span className="field-label">Built in</span>
            <div className="hint">{CATEGORIES.map((c) => c.label).join(' · ')}</div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
