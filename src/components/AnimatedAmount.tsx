import { animate, useMotionValue, useMotionValueEvent } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { formatINR } from '../lib/money';

/** Rupee amount that counts up/down to its new value, like a meter ticking over. */
export default function AnimatedAmount({ value, className }: { value: number; className?: string }) {
  const mv = useMotionValue(0);
  const [shown, setShown] = useState(0);
  const first = useRef(true);

  useMotionValueEvent(mv, 'change', (v) => setShown(Math.round(v)));

  useEffect(() => {
    const controls = animate(mv, value, { duration: first.current ? 1.1 : 0.6, ease: [0.22, 1, 0.36, 1] });
    first.current = false;
    return () => controls.stop();
  }, [value, mv]);

  // Snap to whole rupees mid-animation so it doesn't flicker paise.
  const display = shown === value ? shown : Math.round(shown / 100) * 100;
  return <span className={className}>{formatINR(display)}</span>;
}
