import { motion } from 'motion/react';
import { Coin } from './icons';
import { Overlay } from './Shell';

/** A rupee coin that falls from the top of the screen and lands in the add button. */
export default function CoinDrop({ x, y, onDone }: { x: number; y: number; onDone: () => void }) {
  const endX = x - 22;
  const endY = y - 22;
  const startX = window.innerWidth / 2 - 22;

  return (
    <Overlay>
    <motion.div
      className="coin-drop"
      initial={{ x: startX, y: -60, rotateY: 0, scale: 1.3 }}
      animate={{ x: [startX, (startX + endX) / 2, endX], y: [-60, endY * 0.45, endY], rotateY: 720, scale: [1.3, 1.1, 0.5], opacity: [1, 1, 0] }}
      transition={{ duration: 0.85, ease: 'easeIn', times: [0, 0.5, 1] }}
      onAnimationComplete={onDone}
    >
      <Coin size={44} />
    </motion.div>
    </Overlay>
  );
}
