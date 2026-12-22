import { AnimatePresence, motion } from 'motion/react';
import { Overlay } from './Shell';
import { reloadNow, useUpdateReady } from '../lib/appUpdate';

/** Shown only when a new version arrived while you were in the middle of something. */
export default function UpdateBar() {
  const ready = useUpdateReady();
  return (
    <Overlay>
    <AnimatePresence>
      {ready && (
        <motion.div className="update-bar" role="status" initial={{ y: -60 }} animate={{ y: 0 }} exit={{ y: -60 }}>
          <span>A new version of ExpenseExpress is ready.</span>
          <button type="button" onClick={reloadNow}>
            Reload
          </button>
        </motion.div>
      )}
    </AnimatePresence>
    </Overlay>
  );
}
