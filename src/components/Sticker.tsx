import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useShell } from './shellContext';
import type { ReactNode } from 'react';

export type StickerName = 'coins' | 'jars' | 'chai' | 'suitcase';

const INK = '#141413';

/* Each object is flat shapes lit from the top left: a base, a shade plane, a light edge. */
const ART: Record<StickerName, { w: number; h: number; outline: ReactNode; art: ReactNode }> = {
  coins: {
    w: 128,
    h: 104,
    outline: (
      <>
        <path d="M8 60h58v34a29 8 0 0 1-58 0Z" />
        <ellipse cx="37" cy="60" rx="29" ry="9" />
        <circle cx="88" cy="50" r="34" />
      </>
    ),
    art: (
      <>
        <path d="M8 60v34a29 8 0 0 0 58 0V60Z" fill="#f0a90c" />
        <path d="M46 60h20v34c0 3-8 6-20 7.5Z" fill="#c98a00" />
        <path d="M8 71a29 8 0 0 0 58 0M8 82.5a29 8 0 0 0 58 0" fill="none" stroke={INK} strokeWidth="2" />
        <ellipse cx="37" cy="60" rx="29" ry="9" fill="#ffc928" />
        <circle cx="88" cy="50" r="34" fill="#ffc928" />
        <path d="M112 26a34 34 0 0 1-48 48 34 34 0 1 0 48-48Z" fill="#f0a90c" />
        <circle cx="88" cy="50" r="25" fill="none" stroke={INK} strokeWidth="2" strokeDasharray="2 4" />
        <path d="M78 38h21M78 46h21M83 38c15 0 15 16 0 16h-5l16 13" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M61 41a28 28 0 0 1 14-16" fill="none" stroke="#fff2c4" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  jars: {
    w: 112,
    h: 124,
    outline: (
      <>
        <rect x="28" y="8" width="56" height="18" rx="4" />
        <path d="M22 30h68q8 0 8 10v64q0 14-14 14H28q-14 0-14-14V40q0-10 8-10Z" />
      </>
    ),
    art: (
      <>
        <path d="M22 26h68q8 4 8 14v64q0 14-14 14H28q-14 0-14-14V40q0-10 8-14Z" fill="#dfe6ff" />
        <path d="M14 66q14-7 28 0t28 0 28 0v38q0 14-14 14H28q-14 0-14-14Z" fill="#ffc928" />
        <path d="M78 63q10 0 20 3v38q0 14-14 14H70q8-4 8-16Z" fill="#f0a90c" />
        <rect x="28" y="8" width="56" height="18" rx="4" fill="#d93a1f" />
        <path d="M68 8h12q4 0 4 4v10q0 4-4 4H68Z" fill="#a8260f" />
        <rect x="32" y="76" width="44" height="24" rx="2" fill="#fff" />
        <path d="M39 85h30M39 92h18" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M23 44v14" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  chai: {
    w: 132,
    h: 112,
    outline: (
      <>
        <path d="M8 26h52l-8 78H16Z" />
        <path d="M70 14h54l-8 90H78Z" />
      </>
    ),
    art: (
      <>
        <path d="M8 26h52l-8 78H16Z" fill="#e8ecf5" />
        <path d="M10.5 46h47L52 98H15.5Z" fill="#c9742e" />
        <path d="M44 46h13.5L52 98H40Z" fill="#a4571b" />
        <path d="M10.5 46h47l-.7 7H11.200Z" fill="#eab27a" />
        <path d="M70 14h54l-8 90H78Z" fill="#e8ecf5" />
        <path d="M72.5 38h49L116 98H78Z" fill="#c9742e" />
        <path d="M107 38h14.5L116 98h-13Z" fill="#a4571b" />
        <path d="M72.5 38h49l-.7 8H73.200Z" fill="#eab27a" />
        <path d="M22 58l3 34M34 58v34M46 58l-3 34M85 52l3 40M97 52v40M109 52l-3 40" stroke="#fff" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  suitcase: {
    w: 128,
    h: 116,
    outline: (
      <>
        <path d="M44 30V14q0-6 6-6h28q6 0 6 6v16" />
        <rect x="8" y="28" width="112" height="80" rx="14" />
      </>
    ),
    art: (
      <>
        <path d="M44 30V14q0-6 6-6h28q6 0 6 6v16" fill="none" stroke={INK} strokeWidth="7" />
        <rect x="8" y="28" width="112" height="80" rx="14" fill="#d93a1f" />
        <path d="M96 28h10q14 0 14 14v52q0 14-14 14H90Z" fill="#a8260f" />
        <path d="M30 28h11v80H30ZM87 28h11v80H87Z" fill={INK} />
        <circle cx="64" cy="76" r="17" fill="#ffc928" />
        <path d="M54 78l20-8M61 70l7 12" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <rect x="47" y="38" width="30" height="14" rx="2" fill="#fff" transform="rotate(-7 62 45)" />
        <path d="M17 44v18" stroke="#ff9d87" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
};

/** A die-cut object that lands with a small tilt and drifts slower than the page as you scroll. Decorative only. */
export default function Sticker({ name, height = 84, tilt = 6 }: { name: StickerName; height?: number; tilt?: number }) {
  const still = useReducedMotion();
  const { scroller } = useShell();
  const { scrollY } = useScroll({ container: scroller });
  const y = useTransform(scrollY, [0, 300], [0, still ? 0 : 70]);
  const turn = useTransform(scrollY, [0, 300], [0, still ? 0 : 10]);
  const { w, h, outline, art } = ART[name];
  return (
    <motion.div className="sticker" aria-hidden="true" style={{ y, rotate: turn }}>
      <motion.div initial={{ scale: 0.6, rotate: tilt - 24 }} animate={{ scale: 1, rotate: tilt }} transition={{ type: 'spring', stiffness: 240, damping: 15, delay: 0.08 }}>
        <svg width={(height * w) / h} height={height} viewBox={`0 0 ${w} ${h}`}>
          <g className="cast" opacity=".16" transform="translate(3 5)">
            {outline}
          </g>
          <g className="rim">{outline}</g>
          {art}
        </svg>
      </motion.div>
    </motion.div>
  );
}
