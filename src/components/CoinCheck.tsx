import { motion } from 'motion/react';

/** A checkbox that flips over into a gold coin when ticked. */
export default function CoinCheck({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  return (
    <button type="button" className="coin-check" role="checkbox" aria-checked={checked} aria-label={label} onClick={onToggle}>
      <motion.span
        className="coin-check-inner"
        initial={false}
        animate={{ rotateY: checked ? 180 : 0, scale: checked ? [1, 1.18, 1] : 1 }}
        transition={{ duration: 0.5, ease: [0.3, 1.3, 0.5, 1] }}
      >
        <span className="face front" />
        <span className="face back">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path d="M6 12.5l4 4 8-9" fill="none" stroke="#141413" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </motion.span>
    </button>
  );
}
