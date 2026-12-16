import { motion } from 'motion/react';
import { Coin } from './icons';

/** Suitcase with a luggage tag and a little coin stack that bounces in. */
export default function EmptySuitcase() {
  return (
    <div style={{ position: 'relative', width: 170, height: 130, margin: '0 auto' }}>
      <svg width="170" height="130" viewBox="0 0 170 130" aria-hidden="true">
        <ellipse cx="80" cy="122" rx="62" ry="5" fill="#1b2a41" opacity=".1" />
        <rect x="58" y="16" width="44" height="18" rx="8" fill="none" stroke="#1b2a41" strokeWidth="5" />
        <rect x="24" y="30" width="112" height="86" rx="12" fill="#1f6f6b" />
        <rect x="24" y="30" width="112" height="86" rx="12" fill="none" stroke="#1b2a41" strokeWidth="2.5" />
        <path d="M24 56h112" stroke="#174f4c" strokeWidth="3" />
        <rect x="46" y="30" width="10" height="86" fill="#e3b23c" />
        <rect x="104" y="30" width="10" height="86" fill="#e3b23c" />
        {/* stickers */}
        <circle cx="80" cy="86" r="13" fill="#f4ecda" stroke="#b5442e" strokeWidth="2" strokeDasharray="3 2" />
        <path d="M80 77.5l2.3 5.2 5.6.5-4.2 3.7 1.3 5.5-5-3-5 3 1.3-5.5-4.2-3.7 5.6-.5z" fill="#b5442e" />
        <rect x="64" y="38" width="24" height="12" rx="2" fill="#f4ecda" transform="rotate(-8 76 44)" />
        <path d="M68 42.5h16M68 46h10" stroke="#1b2a41" strokeWidth="1.4" strokeLinecap="round" transform="rotate(-8 76 44)" />
        {/* luggage tag */}
        <path d="M136 44c8 0 12 6 12 14" stroke="#1b2a41" strokeWidth="2" fill="none" />
        <g transform="rotate(14 150 70)">
          <rect x="140" y="56" width="22" height="34" rx="4" fill="#fffaf0" stroke="#1b2a41" strokeWidth="2" />
          <circle cx="151" cy="62" r="2.5" fill="none" stroke="#1b2a41" strokeWidth="1.5" />
          <path d="M145 72h12M145 78h9M145 84h11" stroke="#7a776d" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </svg>
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          style={{ position: 'absolute', left: 0 + i * 4, bottom: 6 + i * 7 }}
          initial={{ y: -90, opacity: 0, rotate: -40 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          transition={{ delay: 0.3 + i * 0.18, type: 'spring', stiffness: 380, damping: 15 }}
        >
          <Coin size={28} />
        </motion.div>
      ))}
    </div>
  );
}
