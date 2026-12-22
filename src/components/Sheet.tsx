import { motion, useDragControls, type PanInfo } from 'motion/react';
import type { FormEventHandler, ReactNode } from 'react';
import { Overlay } from './Shell';

interface Props {
  label: string;
  onClose: () => void;
  /** Makes the sheet a form. */
  onSubmit?: FormEventHandler<HTMLFormElement>;
  children: ReactNode;
}

/** Bottom sheet. Close it by pulling the handle down or tapping outside. */
export default function Sheet({ label, onClose, onSubmit, children }: Props) {
  const controls = useDragControls();
  const props = {
    className: 'sheet',
    role: 'dialog',
    'aria-label': label,
    initial: { y: '100%' },
    animate: { y: 0 },
    exit: { y: '100%' },
    transition: { type: 'spring' as const, stiffness: 380, damping: 38 },
    drag: 'y' as const,
    dragControls: controls,
    dragListener: false,
    dragConstraints: { top: 0, bottom: 0 },
    dragElastic: { top: 0, bottom: 1 },
    onDragEnd: (_: unknown, info: PanInfo) => {
      if (info.offset.y > 120 || (info.offset.y > 20 && info.velocity.y > 500)) onClose();
    },
  };
  const body = (
    <>
      <div className="sheet-handle" onPointerDown={(e) => controls.start(e)}>
        <div className="sheet-grip" />
      </div>
      {children}
    </>
  );
  return (
    <Overlay>
      <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      {onSubmit ? (
        <motion.form {...props} onSubmit={onSubmit} noValidate>
          {body}
        </motion.form>
      ) : (
        <motion.div {...props}>{body}</motion.div>
      )}
    </Overlay>
  );
}
