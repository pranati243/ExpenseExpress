import { motion } from 'motion/react';
import type { Ref } from 'react';
import { PlusIcon } from './icons';
import { Dock } from './Shell';

/** The coin button for adding something. */
export default function Fab({ label, onClick, ref }: { label: string; onClick: () => void; ref?: Ref<HTMLButtonElement> }) {
  return (
    <Dock>
      <motion.button ref={ref} type="button" className="fab" aria-label={label} onClick={onClick} whileTap={{ scale: 0.9 }}>
        <PlusIcon size={30} strokeWidth={2.4} />
      </motion.button>
    </Dock>
  );
}
