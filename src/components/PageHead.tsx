import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import Sticker, { type StickerName } from './Sticker';

/** Big title with its object, shared by the main tabs. */
export default function PageHead({ title, sticker, children }: { title: string; sticker: StickerName; children: ReactNode }) {
  return (
    <header className="page-head">
      <Sticker name={sticker} />
      <h1>
        <motion.span className="word" initial={{ y: 22 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
          {title}
        </motion.span>
      </h1>
      <p>{children}</p>
    </header>
  );
}
