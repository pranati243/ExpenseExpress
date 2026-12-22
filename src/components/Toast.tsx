import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Dock } from './Shell';
import type { ToastData } from './useToast';

export default function Toast({ toast, onHide }: { toast: ToastData | null; onHide: () => void }) {
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!toast) return;
    timer.current = window.setTimeout(onHide, 5000);
    return () => window.clearTimeout(timer.current);
  }, [toast, onHide]);

  return (
    <Dock>
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          className="toast"
          role="status"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        >
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={async () => {
                onHide();
                await toast.undo?.();
              }}
            >
              Undo
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
    </Dock>
  );
}
