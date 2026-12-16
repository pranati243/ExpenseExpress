import { useState } from 'react';
import type { Person } from '../db';
import { PlusIcon } from './icons';

/** Inline "type a name, tap Add". Refuses duplicates (case-insensitive). */
export default function AddBuddy({
  existing,
  onAdd,
  compact,
}: {
  existing: Person[];
  onAdd: (name: string) => void;
  compact?: boolean;
}) {
  const [name, setName] = useState('');
  const trimmed = name.trim();
  const duplicate = existing.some((p) => p.name.trim().toLowerCase() === trimmed.toLowerCase());

  function add() {
    if (!trimmed || duplicate) return;
    onAdd(trimmed);
    setName('');
  }

  return (
    <div className={`add-buddy ${compact ? 'compact' : ''}`}>
      <input
        className="input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            add();
          }
        }}
        placeholder="Add a buddy, e.g. Jane"
        aria-label="Buddy name"
        autoComplete="off"
        enterKeyHint="done"
      />
      <button type="button" className="btn" onClick={add} disabled={!trimmed || duplicate} aria-label="Add buddy">
        <PlusIcon size={18} /> Add
      </button>
    </div>
  );
}
