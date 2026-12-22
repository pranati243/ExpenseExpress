import { animate, useMotionValue, useMotionValueEvent } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { formatINR } from '../lib/money';

/** Last value shown per place, so coming back to a screen doesn't count up from zero again. */
const lastShown = new Map<string, number>();

/** Rupee amount that counts up/down to its new value, like a meter ticking over. */
export default function AnimatedAmount({ value, className, remember }: { value: number; className?: string; remember?: string }) {
  const [from] = useState(() => (remember && lastShown.get(remember)) || 0);
  const mv = useMotionValue(from);
  const [shown, setShown] = useState(from);
  const first = useRef(true);

  useMotionValueEvent(mv, 'change', (v) => setShown(Math.round(v)));

  useEffect(() => {
    const controls = animate(mv, value, { duration: first.current ? 1.1 : 0.6, ease: [0.22, 1, 0.36, 1] });
    first.current = false;
    if (remember) lastShown.set(remember, value);
    return () => controls.stop();
  }, [value, mv, remember]);

  // Snap to whole rupees mid-animation so it doesn't flicker paise.
  const display = shown === value ? shown : Math.round(shown / 100) * 100;
  return <span className={className}>{formatINR(display)}</span>;
}
