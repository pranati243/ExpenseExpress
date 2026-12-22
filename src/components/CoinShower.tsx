import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Coin } from './icons';
import { Overlay } from './Shell';

interface Drop {
  x: number;
  delay: number;
  size: number;
  spin: number;
  drift: number;
  duration: number;
}

function makeDrops(count: number): Drop[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * 92,
    delay: Math.random() * 0.9,
    size: 20 + Math.random() * 20,
    spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 720),
    drift: (Math.random() - 0.5) * 80,
    duration: 1.5 + Math.random() * 1,
  }));
}

/** A one-off shower of rupee coins, for finishing a trip under budget. Skipped when motion is reduced. */
export default function CoinShower({ count = 18, delay = 0.7 }: { count?: number; delay?: number }) {
  const reduce = useReducedMotion();
  const [drops] = useState(() => makeDrops(count));
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setDone(true), (delay + 3.5) * 1000);
    return () => window.clearTimeout(t);
  }, [delay]);

  if (reduce || done) return null;

  return (
    <Overlay>
    <div className="coin-shower" aria-hidden="true">
      {drops.map((d, i) => (
        <motion.div
          key={i}
          className="coin-shower-coin"
          style={{ left: `${d.x}%` }}
          initial={{ y: -80, x: 0, rotateY: 0 }}
          animate={{ y: '110vh', x: d.drift, rotateY: d.spin }}
          transition={{ duration: d.duration, delay: delay + d.delay, ease: [0.45, 0, 0.9, 0.6] }}
        >
          <Coin size={d.size} />
        </motion.div>
      ))}
    </div>
    </Overlay>
  );
}
