import type { SVGProps } from 'react';
import { todayISO } from '../lib/dates';

/*
 * Small solid objects used for spends, money in, wallets, travel and the tab bar.
 * The body takes currentColor (your category colour). Details use --icon-cut (what shows
 * through) and --icon-pop (the bright part), so a dark or coloured background can restyle them.
 */
export type ObjectProps = SVGProps<SVGSVGElement> & { size?: number };

const INK = 'var(--icon-ink, #141413)';
const CUT = 'var(--icon-cut, #fff)';
const POP = 'var(--icon-pop, #ffc928)';
const shade = { fill: '#141413', fillOpacity: 0.24 };
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function Obj({ size = 24, children, ...rest }: ObjectProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}

const Wheel = ({ x, y = 25, r = 3.6 }: { x: number; y?: number; r?: number }) => (
  <>
    <circle cx={x} cy={y} r={r} fill={INK} />
    <circle cx={x} cy={y} r={r * 0.36} fill={CUT} />
  </>
);

/* ---------- Categories ---------- */

/** Transport: a highway kilometre stone. */
export const MilestoneObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M7 28V13a9 9 0 0 1 18 0v15Z" />
    <path d="M7 14v-1a9 9 0 0 1 18 0v1Z" fill={POP} />
    <path d="M20.5 5.2A9 9 0 0 1 25 13v15h-4.5Z" {...shade} />
    <path d="M11 18.5h7M11 22.5h5" stroke={CUT} strokeWidth="2.2" {...line} />
    <rect x="3.5" y="26.5" width="25" height="3.5" rx="1.7" fill={INK} />
  </Obj>
);

/** Stay: a reception bell. */
export const BellObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="14.2" y="7" width="3.6" height="5" fill={INK} />
    <circle cx="16" cy="6.5" r="2.9" fill={POP} />
    <path d="M4.5 23a11.5 12.5 0 0 1 23 0Z" />
    <path d="M18.5 10.8A11.5 12.5 0 0 1 27.5 23h-6q0-8-3-12.2Z" {...shade} />
    <path d="M8.5 19.5q1-4 4.2-5.7" stroke={CUT} strokeWidth="2.2" {...line} />
    <rect x="2.5" y="23.5" width="27" height="4.5" rx="2.2" fill={INK} />
  </Obj>
);

/** Food: a plump samosa with a crimped edge and a katori of green chutney. */
export const SamosaObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M12.6 3.6q1.9-2.6 3.9 0Q23 12 27.4 22.4q1.2 3.6-2.4 4.2-10.5 1.6-20.5 0Q.9 26 2 22.4 5.5 12 12.6 3.6Z" />
    <path d="M16.5 3.6Q23 12 27.4 22.4q1.2 3.6-2.4 4.2-3.5.5-7 .7Q19.5 14 14.5 2.3q1 0 2 1.3Z" {...shade} />
    <path d="M4.8 22.8q9.7 1.7 19.8 0" stroke={POP} strokeWidth="2.2" strokeDasharray=".1 3.9" {...line} />
    <path d="M8.3 16.5q1.6-4.2 4-7.5" stroke={CUT} strokeWidth="2" {...line} />
    <path d="M17 23h13.5q0 7-5 7h-3.5q-5 0-5-7Z" fill={INK} />
    <ellipse cx="23.75" cy="23" rx="6.75" ry="2.5" fill="#5fb246" />
  </Obj>
);

/** Activities: a paper kite. */
export const KiteObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 23l5 7H11Z" fill={POP} />
    <path d="M16 2 28 13.5 16 26 4 13.5Z" />
    <path d="M16 2 28 13.5 16 26Z" {...shade} />
    <path d="M16 3.5v21M6 13.5q10-7 20 0" stroke={CUT} strokeWidth="1.7" {...line} />
  </Obj>
);

/** Shopping: a block-printed cloth bag. */
export const JholaObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M10.5 14V9a5.5 5.5 0 0 1 11 0v5" stroke={INK} strokeWidth="2.4" {...line} />
    <path d="M6 11h20l2 16.5q.2 2-1.8 2H5.8q-2 0-1.8-2Z" />
    <path d="M21.5 11H26l2 16.5q.2 2-1.8 2H22Z" {...shade} />
    <path d="m5.2 22 3.6-4 3.6 4 3.6-4 3.6 4 3.6-4 3.6 4" stroke={CUT} strokeWidth="2" {...line} />
    <circle cx="8.8" cy="25.5" r="1.2" fill={POP} />
    <circle cx="16" cy="25.5" r="1.2" fill={POP} />
    <circle cx="23.2" cy="25.5" r="1.2" fill={POP} />
  </Obj>
);

/** Visa & docs: a passport with a slip tucked in. */
export const PassportObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="m15 1.5 9 1.8-1.5 8-9-1.8Z" fill={POP} />
    <rect x="6" y="5.5" width="20" height="25" rx="2.5" />
    <path d="M8.5 5.5H11v25H8.5Q6 30.5 6 28V8q0-2.5 2.5-2.5Z" {...shade} />
    <circle cx="18.5" cy="15.5" r="4.3" stroke={CUT} strokeWidth="1.8" fill="none" />
    <path d="M14.5 15.5h8M18.5 11.5v8M15.5 25h6" stroke={CUT} strokeWidth="1.7" {...line} />
  </Obj>
);

/** Gear: a rucksack with a rolled mat. */
export const RucksackObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M5 17q-2 1-2 4v5h4M27 17q2 1 2 4v5h-4" fill={INK} />
    <path d="M6 14q0-6.5 10-6.5T26 14v13q0 3-3 3H9q-3 0-3-3Z" />
    <path d="M21.5 8.5q4.5 1.5 4.5 5.5v13q0 3-3 3h-1.5Z" {...shade} />
    <rect x="5" y="2" width="22" height="6.5" rx="3.2" fill={POP} />
    <path d="M10.5 2v6.5M21.5 2v6.5" stroke={INK} strokeWidth="2" />
    <rect x="10" y="19" width="12" height="7.5" rx="1.8" fill={CUT} />
    <path d="M10 21.8h12M16 21.8v1.7M11 14h10" stroke={INK} strokeWidth="1.7" {...line} />
  </Obj>
);

/** Misc: a spare button from the odds-and-ends tin. */
export const ButtonObject = (p: ObjectProps) => (
  <Obj {...p}>
    <circle cx="16" cy="16" r="13.5" />
    <path d="M25.5 6.5a13.5 13.5 0 0 1-19 19 13.5 13.5 0 0 0 19-19Z" {...shade} />
    <circle cx="16" cy="16" r="9" fill="none" stroke={CUT} strokeWidth="1.6" />
    <path d="m13 13 6 6M19 13l-6 6" stroke={POP} strokeWidth="2.2" {...line} />
    <circle cx="13" cy="13" r="1.7" fill={INK} />
    <circle cx="19" cy="13" r="1.7" fill={INK} />
    <circle cx="13" cy="19" r="1.7" fill={INK} />
    <circle cx="19" cy="19" r="1.7" fill={INK} />
  </Obj>
);

/* ---------- Travel, side-on and facing right ---------- */

export const PlaneObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M3 6h5l6 9H5Z" />
    <path d="M3 6h5l6 9H5Z" {...shade} />
    <path d="M4 13h17q7 0 9 4.5-1.5 3.5-8 3.5H9q-4.5 0-5-4Z" />
    <path d="M23.5 13.2q5 .8 6.5 4.3h-6.5Z" fill={POP} />
    <path d="M12 18h9l-8 10.5H8.5Z" fill={INK} />
    <path d="M12 16h.1M15.5 16h.1M19 16h.1" stroke={CUT} strokeWidth="2.2" {...line} />
  </Obj>
);

export const TrainObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M2 9q0-2.5 2.5-2.5H18q8.5 0 12 11V24H2Z" />
    <path d="M2 18.5h28V21H2Z" fill={POP} />
    <path d="M5 10h5v5H5ZM12 10h5v5h-5ZM20 10q4 .5 6 5h-6Z" fill={CUT} />
    <path d="M2 21h28v3H2Z" {...shade} />
    <Wheel x={8} y={25.5} r={3} />
    <Wheel x={16} y={25.5} r={3} />
    <Wheel x={24} y={25.5} r={3} />
  </Obj>
);

export const BusObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M7 5V3h14v2" fill={INK} />
    <path d="M2 8q0-3 3-3h21q4 0 4 4v15.5H2Z" />
    <path d="M5 9h5.5v6H5ZM12.5 9H18v6h-5.5ZM20 9h8q.5 0 .5 1v5H20Z" fill={CUT} />
    <path d="M2 17.5h28V20H2Z" fill={POP} />
    <path d="M2 21.5h28v3H2Z" {...shade} />
    <Wheel x={9} />
    <Wheel x={23} />
  </Obj>
);

export const CarObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M2 24.5V18q0-2 2.5-2.5l4-1L12 9q1-1.5 3-1.5h5.5q2 0 3 1.5l3 5.5q3.5.5 3.5 4v6Z" />
    <path d="M11.5 14.5 14 10.5q.4-.5 1.2-.5h1.3v4.5ZM18.5 10h1.7q.8 0 1.2.7l2 3.8h-4.9Z" fill={CUT} />
    <path d="M2 21h28v3.5H2Z" {...shade} />
    <rect x="26.5" y="16.5" width="3.5" height="2.6" rx="1.3" fill={POP} />
    <Wheel x={9} />
    <Wheel x={23} />
  </Obj>
);

/** A kaali-peeli: the bright roof and sign set it apart from the plain car. */
export const TaxiObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="14" y="3.5" width="7" height="4" rx="1" fill={INK} />
    <path d="M7.5 15.5 12 8.5q.8-1.5 2.5-1.5h6q2 0 3 1.5l3.5 7Z" fill={POP} />
    <path d="M2 24.5V18q0-3 3.5-3.5h21q3.5.5 3.5 4v6Z" />
    <path d="M11.5 14.5 14 10.5q.4-.5 1.2-.5h1.3v4.5ZM18.5 10h1.7q.8 0 1.2.7l2 3.8h-4.9Z" fill={CUT} />
    <path d="M2 21h28v3.5H2Z" {...shade} />
    <Wheel x={9} />
    <Wheel x={23} />
  </Obj>
);

/** Auto-rickshaw. */
export const AutoObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M4 16v-5q0-6 6.5-6H19q4 0 5.5 3.5L27.5 16Z" fill={POP} />
    <path d="M12.5 16V9H19q2 0 2.8 1.8L24 16Z" fill={CUT} />
    <path d="M3 15.5h9.5V19H20v-3.5h7.5L30 20v5H3Z" />
    <path d="M3 21.5h27V25H3Z" {...shade} />
    <Wheel x={8.5} y={26} r={3.4} />
    <Wheel x={25} y={26} r={3.4} />
  </Obj>
);

/** Scooter. */
export const ScooterObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M19 5.5h5.5L28 22" stroke={INK} strokeWidth="2.6" {...line} />
    <path d="M3 23q0-8.5 8-8.5h4.5Q16 21 20 21h1.5l1-10h3.2L27 21q-3.5.5-4 4H3Z" />
    <path d="M3 22h20.5l-.5 3H3Z" {...shade} />
    <rect x="4.5" y="11" width="12" height="4" rx="2" fill={INK} />
    <circle cx="26" cy="9" r="2.6" fill={POP} />
    <Wheel x={8} y={26} r={3.5} />
    <Wheel x={27} y={26} r={3.5} />
  </Obj>
);

export const FuelObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M19 13h2.5q2 0 2 2v7a2.7 2.7 0 0 0 5.4 0V11l-4-4" stroke={INK} strokeWidth="2.3" {...line} />
    <path d="M4.5 6q0-3 3-3h9q3 0 3 3v22h-15Z" />
    <path d="M15.5 3h1q3 0 3 3v22h-4Z" {...shade} />
    <rect x="7.3" y="6.5" width="9.4" height="6" rx="1" fill={CUT} />
    <path d="M12 15.5q3.5 4 3.5 6.2a3.5 3.5 0 0 1-7 0q0-2.2 3.5-6.2Z" fill={POP} />
    <rect x="2.5" y="27" width="19" height="3" rx="1.5" fill={INK} />
  </Obj>
);

export const ParkingObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="14.3" y="20" width="3.4" height="10" fill={INK} />
    <rect x="5" y="2" width="22" height="20.5" rx="4" />
    <path d="M22 2h1q4 0 4 4v12.5q0 4-4 4h-1Z" {...shade} />
    <path d="M12.5 18V6.8h4.2a3.5 3.5 0 0 1 0 7h-4.2" stroke={CUT} strokeWidth="3" {...line} />
    <rect x="9.5" y="28" width="13" height="2.6" rx="1.3" fill={POP} />
  </Obj>
);

export const BoatObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M15.5 2.5v19" stroke={INK} strokeWidth="2.2" {...line} />
    <path d="M17.5 3.5q9 6 9.5 15h-9.5Z" fill={POP} />
    <path d="M13.5 7.5v11H5q1.5-7 8.5-11Z" />
    <path d="M13.5 7.5v11H5q1.5-7 8.5-11Z" {...shade} />
    <path d="M2.5 21h27l-4 8.5h-18Z" />
    <path d="M5 25h22" stroke={CUT} strokeWidth="1.8" {...line} />
  </Obj>
);

/* ---------- Extra choices ---------- */

export const GiftObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M15.5 10Q6 10 7.5 5.5 9.5 1.5 16 10q6.5-8.5 8.5-4.5Q26 10 16.5 10Z" fill={INK} />
    <rect x="5" y="13" width="22" height="16.5" rx="2" />
    <rect x="3" y="9.5" width="26" height="6" rx="1.5" />
    <path d="M5 15.5h22v2.2H5Z" {...shade} />
    <rect x="13.5" y="9.5" width="5" height="20" fill={POP} />
  </Obj>
);

/** Health: a two-tone capsule. */
export const CapsuleObject = (p: ObjectProps) => (
  <Obj {...p}>
    <g transform="rotate(-45 16 16)">
      <rect x="1.5" y="9" width="29" height="14" rx="7" />
      <path d="M16 9h7.5a7 7 0 0 1 0 14H16Z" fill={POP} />
      <path d="M1.7 17.5h28.6Q29.5 23 23.5 23h-15q-6 0-6.8-5.5Z" {...shade} />
      <path d="M7.5 12.7h5M19.5 12.7h4" stroke={CUT} strokeWidth="2" {...line} />
    </g>
  </Obj>
);

export const CameraObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M10 8.5 12 4h8l2 4.5Z" fill={INK} />
    <rect x="2.5" y="8" width="27" height="20" rx="3.5" />
    <path d="M2.5 22h27v2.5q0 3.5-3.5 3.5H6q-3.5 0-3.5-3.5Z" {...shade} />
    <circle cx="16" cy="18" r="7" fill={CUT} />
    <circle cx="16" cy="18" r="4.8" fill={INK} />
    <path d="M13.8 17q.6-1.4 2-1.7" stroke={CUT} strokeWidth="1.5" {...line} />
    <rect x="23" y="11" width="4" height="3" rx="1" fill={POP} />
  </Obj>
);

/** Coffee: a ribbed cutting-chai glass. */
export const ChaiObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M6.5 3h19L22.7 29.5H9.3Z" />
    <path d="M6.5 3h19l-.6 6H7.1Z" fill={INK} fillOpacity=".12" />
    <path d="M8.3 4.8h15.4L23.3 9H8.7Z" fill={CUT} />
    <path d="M7.1 9h17.8l-.3 2.8H7.4Z" fill={POP} />
    <path d="M12.2 15.5l.8 10.5M16 15.5V26M19.8 15.5 19 26" stroke={CUT} strokeOpacity=".75" strokeWidth="1.8" {...line} />
  </Obj>
);

/** Phone: a handset with a recharge bolt. */
export const PhoneObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="7" y="1.5" width="18" height="29" rx="4" />
    <rect x="9.8" y="5" width="12.4" height="20" rx="1" fill={CUT} />
    <path d="M17.5 7.5 11.8 16h3.7l-1 6.5 5.7-8.8h-3.7Z" fill={POP} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M14.5 27.8h3" stroke={CUT} strokeWidth="1.7" {...line} />
  </Obj>
);

export const ReceiptObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M6 2h20v28l-3.3-2.7L19.3 30 16 27.3 12.7 30l-3.4-2.7L6 30Z" />
    <path d="M22 2h4v28l-3.3-2.7-.7.5Z" {...shade} />
    <path d="M10 7.5h9M10 12h6" stroke={CUT} strokeWidth="2" {...line} />
    <rect x="9.5" y="17" width="10" height="5" rx="1" fill={POP} />
  </Obj>
);

/* ---------- Money in and wallets ---------- */

/** A cloth potli tied at the neck. */
export const PotliObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M9 2.5q3.5 2 7 0 3.5 2 7 0L20 9.5h-8Z" />
    <path d="M11.5 10h9Q28 16 28 22.5q0 7-7 7H11q-7 0-7-7Q4 16 11.5 10Z" />
    <path d="M20.5 10Q28 16 28 22.5q0 7-7 7h-2.5Q26 22 20.5 10Z" {...shade} />
    <rect x="9.5" y="8" width="13" height="3.6" rx="1.8" fill={POP} />
    <path d="M12.5 15.5h7M12.5 18.5h7M14.5 15.5c4 0 4 5.5 0 5.5h-1.5l5 4.5" stroke={CUT} strokeWidth="1.7" {...line} />
  </Obj>
);

export const BankObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 2 30 11v2.5H2V11Z" />
    <path d="M16 2 30 11v2.5H16Z" {...shade} />
    <circle cx="16" cy="9" r="2.2" fill={POP} />
    <path d="M5 15h4v9H5ZM14 15h4v9h-4ZM23 15h4v9h-4Z" />
    <rect x="2" y="25.5" width="28" height="4" rx="1" fill={INK} />
  </Obj>
);

export const BriefcaseObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M11 9V6q0-2 2-2h6q2 0 2 2v3" stroke={INK} strokeWidth="2.6" {...line} />
    <rect x="2.5" y="8.5" width="27" height="20" rx="3" />
    <path d="M2.5 18.5h27v7q0 3-3 3h-21q-3 0-3-3Z" {...shade} />
    <path d="M5.5 13h7" stroke={CUT} strokeWidth="1.9" {...line} />
    <rect x="13" y="16" width="6" height="5.5" rx="1.3" fill={POP} />
  </Obj>
);

/** Refund: a coin on its way back. */
export const RefundObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M7.5 9.5A11.3 11.3 0 1 1 5 19" stroke="currentColor" strokeWidth="4.2" {...line} />
    <path d="M2.5 4.5 13 6.5 6 14.5Z" />
    <circle cx="16" cy="16.5" r="5.6" fill={POP} />
    <path d="M13.8 14.3h4.4M13.8 16.5h4.4M15 14.3c3 0 3 3.7 0 3.7l2.5 2" stroke={INK} strokeWidth="1.3" {...line} />
  </Obj>
);

export const CashObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="5.5" y="5.5" width="24" height="14" rx="2" fill={INK} />
    <rect x="2.5" y="10" width="25" height="15.5" rx="2" />
    <path d="M22 10h3.5q2 0 2 2v11.5q0 2-2 2H22Z" {...shade} />
    <circle cx="15" cy="17.8" r="4.3" fill={POP} />
    <path d="M6.2 14v7.5M23.8 14v7.5" stroke={CUT} strokeWidth="1.8" {...line} />
  </Obj>
);

export const CardObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="2" y="6" width="28" height="20.5" rx="3.5" />
    <path d="M2 10h28v4.5H2Z" fill={INK} />
    <rect x="5.5" y="18" width="6" height="4.8" rx="1.2" fill={POP} />
    <path d="M20 21h5.5" stroke={CUT} strokeWidth="2" {...line} />
  </Obj>
);

/** UPI: a phone showing a scan code. */
export const ScanObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="6.5" y="1.5" width="19" height="29" rx="4" />
    <rect x="9.3" y="5" width="13.4" height="19" rx="1" fill={CUT} />
    <path d="M11 7h4.5v4.5H11ZM16.7 7h4.3v4.5h-4.3ZM11 12.7h4.5V17H11Z" fill={INK} />
    <path d="M17 13h4v4h-4ZM11 19h10v3H11Z" fill={POP} />
    <path d="M14.5 27.3h3" stroke={CUT} strokeWidth="1.7" {...line} />
  </Obj>
);

/* ---------- Tab bar ---------- */

/** Home: a coin-bank house, with a rupee going in through the roof. */
export const HouseObject = (p: ObjectProps) => (
  <Obj {...p}>
    <circle cx="16" cy="6.5" r="5.5" fill={POP} />
    <path d="M14 4.6h4M14 6.6h4" stroke={INK} strokeWidth="1.3" {...line} />
    <path d="M5 17h22v10.5q0 2-2 2H7q-2 0-2-2Z" />
    <path d="M21.5 17H27v10.5q0 2-2 2h-3.5Z" {...shade} />
    <path d="M9 9.5h14l7.6 6.8q1 1.7-1.1 1.7h-27q-2.1 0-1.1-1.7Z" fill={INK} />
    <path d="M12 29.5v-4.5a4 4 0 0 1 8 0v4.5Z" fill={CUT} />
  </Obj>
);

/** A tear-off calendar block showing today's date. */
export const DateBlockObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M4 8h24v18l-4.5 4H6.5q-2.5 0-2.5-2.5Z" />
    <path d="M28 26h-4.5v4Z" fill={INK} />
    <path d="M4 7q0-3 3-3h18q3 0 3 3v3.5H4Z" fill={POP} />
    <path d="M10.5 2v5M21.5 2v5" stroke={INK} strokeWidth="2.4" {...line} />
    <text x="16" y="24.5" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="14" letterSpacing="-.6" fill={CUT}>
      {Number(todayISO().slice(8))}
    </text>
  </Obj>
);

export const JarObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="8.5" y="2" width="15" height="5" rx="1.5" fill={INK} />
    <path d="M7.5 8.5h17q2.5 1.5 2.5 4.5v12q0 5-5 5H10q-5 0-5-5V13q0-3 2.5-4.5Z" />
    <path d="M7.5 18q4.2-2 8.5 0t8.5 0v7q0 2.5-2.5 2.5H10q-2.5 0-2.5-2.5Z" fill={POP} />
    <path d="M9.5 12v2.5" stroke={CUT} strokeWidth="2.2" {...line} />
  </Obj>
);

/** Two chai glasses mid-cheers. */
export const CheersObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 1.5v3.5M10.5 3l1.5 3M21.5 3 20 6" stroke={POP} strokeWidth="2" {...line} />
    <g transform="rotate(12 9 19)">
      <path d="M3 9h12l-1.7 19.5H4.7Z" />
      <path d="M4.7 11h8.6l-.2 3H4.9Z" fill={CUT} />
    </g>
    <g transform="rotate(-12 23 19)">
      <path d="M17 9h12l-1.7 19.5h-8.6Z" />
      <path d="M17 9h12l-1.7 19.5h-8.6Z" {...shade} />
      <path d="M18.7 11h8.6l-.2 3h-8.2Z" fill={CUT} />
    </g>
  </Obj>
);

export const SuitcaseObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M11 9V5q0-2 2-2h6q2 0 2 2v4" stroke={INK} strokeWidth="2.6" {...line} />
    <rect x="2.5" y="8.5" width="27" height="20.5" rx="4" />
    <path d="M7 8.5h3.5V29H7ZM21.5 8.5H25V29h-3.5Z" fill={INK} />
    <circle cx="16" cy="18.8" r="4" fill={POP} />
  </Obj>
);

/* ---------- Everyday things, for your own categories, types and goals ---------- */

/** Groceries: a shopping basket with greens on top. */
export const BasketObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M9 13q-1-7 3.5-9 3.5 3 2.5 9Z" fill="#5fb246" />
    <circle cx="20" cy="9.5" r="5" fill={POP} />
    <path d="M4 14h24l-2.5 13.5q-.4 2-2.4 2H8.9q-2 0-2.4-2Z" />
    <path d="M22.5 14H28l-2.5 13.5q-.4 2-2.4 2H20Z" {...shade} />
    <path d="M11 19.5v5.5M16 19.5v5.5M21 19.5v5.5" stroke={CUT} strokeWidth="2.1" {...line} />
    <rect x="2" y="12" width="28" height="4" rx="2" fill={INK} />
  </Obj>
);

/** Celebrations: a cake with one candle. */
export const CakeObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 1.5q3.2 3.6 0 6-3.2-2.4 0-6Z" fill={POP} />
    <rect x="14.8" y="7.5" width="2.4" height="6" fill={INK} />
    <path d="M5 27V16q0-3 3-3h16q3 0 3 3v11Z" />
    <path d="M22 13h2q3 0 3 3v11h-5Z" {...shade} />
    <path d="M5 16q0-3 3-3h16q3 0 3 3v2q-1.8 3.5-3.7 0-1.8 3.5-3.6 0-1.9 3.5-3.7 0-1.8 3.5-3.7 0-1.8 3.5-3.6 0-1.9 3.5-3.7 0Z" fill={CUT} />
    <rect x="2" y="26" width="28" height="3.8" rx="1.9" fill={INK} />
  </Obj>
);

/** Clothes: a T-shirt. */
export const ShirtObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M11 4 3 8.5q-1.5 1-.8 2.6L5 17l4-1.5V27q0 2 2 2h10q2 0 2-2V15.5l4 1.5 2.8-5.9q.7-1.6-.8-2.6L21 4q-5 4-10 0Z" />
    <path d="M21 4l8 4.5q1.5 1 .8 2.6L27 17l-4-1.5V27q0 2-2 2h-2.5V5.5Q20 5 21 4Z" {...shade} />
    <path d="M11 4q5 4 10 0" stroke={INK} strokeWidth="2.2" {...line} />
    <path d="M9.5 19.5h13" stroke={POP} strokeWidth="3" />
    <path d="M9.5 23.5h13" stroke={CUT} strokeWidth="1.8" />
  </Obj>
);

/** Grooming: scissors. */
export const ScissorsObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M9 2.5q-2.5 2-.5 5.5l8.8 14 3-2Z" fill={INK} />
    <path d="M23 2.5q2.5 2 .5 5.5l-8.8 14-3-2Z" />
    <circle cx="9" cy="24.5" r="4" fill="none" stroke="currentColor" strokeWidth="3" />
    <circle cx="23" cy="24.5" r="4" fill="none" stroke="currentColor" strokeWidth="3" />
    <circle cx="16" cy="15.3" r="1.7" fill={POP} />
  </Obj>
);

/** Fitness: a dumbbell. */
export const DumbbellObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="8" y="14" width="16" height="4" fill={INK} />
    <rect x="1" y="12" width="4" height="8" rx="1.8" fill={POP} />
    <rect x="27" y="12" width="4" height="8" rx="1.8" fill={POP} />
    <rect x="4" y="7" width="7" height="18" rx="2.5" />
    <rect x="21" y="7" width="7" height="18" rx="2.5" />
    <path d="M8.5 7q2.5 0 2.5 2.5v13q0 2.5-2.5 2.5ZM25.5 7q2.5 0 2.5 2.5v13q0 2.5-2.5 2.5Z" {...shade} />
  </Obj>
);

/** Reading: a book with a ribbon. */
export const BookObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M6 25V6q0-4 4-4h16v24H10q-4 0-4 2Z" />
    <path d="M6 6q0-4 4-4h1v24h-1q-4 0-4 2Z" {...shade} />
    <path d="M26 25.5H9.5a2.3 2.3 0 0 0 0 4.5H26Z" fill={CUT} />
    <path d="M26 25.5H9.5a2.3 2.3 0 0 0 0 4.5H26" stroke={INK} strokeWidth="1.8" {...line} />
    <path d="M15 8.5h7M15 12.5h5" stroke={CUT} strokeWidth="2.1" {...line} />
    <path d="M19.5 25.5h4V32l-2-1.6-2 1.6Z" fill={POP} />
  </Obj>
);

/** Studies: a graduation cap. */
export const GradCapObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M7.5 14v8.5q0 4 8.5 4t8.5-4V14Z" fill={INK} />
    <path d="M16 4.5 31 12 16 19.5 1 12Z" />
    <path d="M16 4.5 31 12 16 19.5Z" {...shade} />
    <path d="M16 12q8 .5 11.5 3v7" stroke={POP} strokeWidth="2.2" {...line} />
    <path d="M25.5 21.5h4l.6 6h-5.2Z" fill={POP} />
  </Obj>
);

/** Electronics: a laptop. */
export const LaptopObject = (p: ObjectProps) => (
  <Obj {...p}>
    <rect x="4.5" y="5" width="23" height="18" rx="2.5" />
    <rect x="7.5" y="8" width="17" height="12" rx="1" fill={CUT} />
    <path d="M10.5 12h7M10.5 16h4" stroke="currentColor" strokeWidth="2" {...line} />
    <circle cx="20.5" cy="15.8" r="2.2" fill={POP} />
    <path d="M1 23h30v1.5q0 3-3 3H4q-3 0-3-3Z" fill={INK} />
  </Obj>
);

/** Internet: a router with signal. */
export const WifiObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M9.5 9.5a9.2 9.2 0 0 1 13 0" stroke={POP} strokeWidth="2.6" {...line} />
    <path d="M12.7 13.2a4.7 4.7 0 0 1 6.6 0" stroke={POP} strokeWidth="2.6" {...line} />
    <path d="M6 18V6M26 18V6" stroke={INK} strokeWidth="2.5" {...line} />
    <rect x="2.5" y="17.5" width="27" height="10" rx="3" />
    <path d="M23 17.5h3.5q3 0 3 3v4q0 3-3 3H23Z" {...shade} />
    <circle cx="8" cy="22.5" r="1.6" fill={CUT} />
    <circle cx="13" cy="22.5" r="1.6" fill={CUT} />
    <rect x="6" y="27" width="4" height="2.5" fill={INK} />
    <rect x="22" y="27" width="4" height="2.5" fill={INK} />
  </Obj>
);

/** Electricity: a light bulb. */
export const BulbObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 1.5a10 10 0 0 1 6 18q-1.5 1.3-1.5 3h-9q0-1.7-1.5-3a10 10 0 0 1 6-18Z" />
    <path d="M19 2a10 10 0 0 1 3 17.5q-1.5 1.3-1.5 3H17Q23 13 19 2Z" {...shade} />
    <path d="M17.5 6 12 13h3.5l-1 5.5 5.5-7h-3.5Z" fill={POP} />
    <path d="M11.5 22.5h9v4q0 3.5-3.5 3.5h-2q-3.5 0-3.5-3.5Z" fill={INK} />
    <path d="M12.5 26h7" stroke={CUT} strokeWidth="1.5" {...line} />
  </Obj>
);

/** Water: a drop. */
export const DropObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 1.5q10 11.5 10 18a10 10 0 0 1-20 0q0-6.5 10-18Z" />
    <path d="M16 1.5q10 11.5 10 18a10 10 0 0 1-12 9.8Q26 21 16 1.5Z" {...shade} />
    <path d="M10.2 19.5q.3 4 3.8 5.5" stroke={CUT} strokeWidth="2.4" {...line} />
  </Obj>
);

/** Repairs: a hammer. */
export const HammerObject = (p: ObjectProps) => (
  <Obj {...p}>
    <g transform="rotate(38 16 16)">
      <rect x="13.8" y="9" width="4.6" height="22" rx="2.3" />
      <path d="M13.8 21h4.6v7.7q0 2.3-2.3 2.3t-2.3-2.3Z" fill={POP} />
      <path d="M6 3.5h15q4.5 0 6.5 5-3.5-1.5-6.5 1.5H6Z" fill={INK} />
      <rect x="4" y="2.5" width="4.5" height="8.5" rx="1.2" fill={INK} />
    </g>
  </Obj>
);

/** Films and subscriptions: a clapperboard. */
export const FilmObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M3 13h26v13.5q0 3-3 3H6q-3 0-3-3Z" />
    <path d="M24 13h5v13.5q0 3-3 3h-2Z" {...shade} />
    <path d="m13 17 7.5 4.3-7.5 4.2Z" fill={POP} />
    <path d="m2.5 8 24-5.5 1.2 4.7-24 5.5Z" fill={INK} />
    <path d="m8.5 6.7 3.7 3.9M15.5 5l3.7 4M22 3.5l3.7 4" stroke={CUT} strokeWidth="2.2" />
  </Obj>
);

/** Music: a pair of notes. */
export const MusicObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M11 25V6l16-3.5V22" stroke="currentColor" strokeWidth="3" {...line} />
    <path d="M9.5 5.5 28.5 1.3v6.5L9.5 12Z" />
    <ellipse cx="7.8" cy="25.3" rx="5" ry="4" fill={INK} transform="rotate(-15 7.8 25.3)" />
    <ellipse cx="23.8" cy="22.3" rx="5" ry="4" fill={POP} transform="rotate(-15 23.8 22.3)" />
  </Obj>
);

/** Games: a controller. */
export const GameObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M9.5 8h13q5 0 6.5 7l1.5 7.5q.7 4-2.5 4.5-2 .3-3.7-2L22 22H10l-2.3 3Q6 27.3 4 27 .8 26.5 1.5 22.5L3 15q1.5-7 6.5-7Z" />
    <path d="M22.5 8q5 0 6.5 7l1.5 7.5q.7 4-2.5 4.5-2 .3-3.7-2Q27 16 20 8Z" {...shade} />
    <path d="M10.5 12v6M7.5 15h6" stroke={CUT} strokeWidth="2.4" {...line} />
    <circle cx="20" cy="16.5" r="1.9" fill={POP} />
    <circle cx="23.8" cy="13" r="1.9" fill={POP} />
  </Obj>
);

/** Sport: a cricket bat and ball. */
export const CricketObject = (p: ObjectProps) => (
  <Obj {...p}>
    <g transform="rotate(40 16 16)">
      <rect x="14.3" y="-2" width="3.6" height="12" rx="1.8" fill={INK} />
      <path d="M11.5 12q0-3.5 4.6-3.5t4.6 3.5v18q0 3-4.6 3t-4.6-3Z" />
      <path d="M17.5 8.6q3.2.4 3.2 3.4v18q0 2.6-3.2 3Z" {...shade} />
    </g>
    <circle cx="24.5" cy="24.5" r="5" fill={POP} />
    <path d="M21.5 22q3 1.5 5.5 5.5" stroke={INK} strokeWidth="1.5" strokeDasharray="1.6 1.4" fill="none" />
  </Obj>
);

/** Loved ones and giving: a heart. */
export const HeartObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 28.5Q2 19.5 2 11.2 2 4 9 4q4.5 0 7 4.5Q18.5 4 23 4q7 0 7 7.2 0 8.3-14 17.3Z" />
    <path d="M23 4q7 0 7 7.2 0 8.3-14 17.3Q27 15 23 4Z" {...shade} />
    <path d="M6.2 12q0-3.3 3-3.8" stroke={CUT} strokeWidth="2.4" {...line} />
  </Obj>
);

/** Anything special: a star. */
export const StarObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="m16 2.5 4.2 8.7 9.5 1.3-6.9 6.6 1.7 9.5L16 24l-8.5 4.6 1.7-9.5-6.9-6.6 9.5-1.3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="m16 2.5 4.2 8.7 9.5 1.3-6.9 6.6 1.7 9.5L16 24Z" {...shade} />
    <circle cx="16" cy="16.5" r="3.4" fill={POP} />
  </Obj>
);

/** Pets: a paw. */
export const PawObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 15q4 0 7 5.5 3.5 7-2 8.5-2.5.5-5-.8-2.5 1.3-5 .8-5.5-1.5-2-8.5Q12 15 16 15Z" />
    <ellipse cx="4.9" cy="15" rx="3" ry="4" transform="rotate(-22 4.9 15)" />
    <ellipse cx="27.1" cy="15" rx="3" ry="4" transform="rotate(22 27.1 15)" />
    <ellipse cx="11.3" cy="7.5" rx="3.3" ry="4.6" transform="rotate(-6 11.3 7.5)" />
    <ellipse cx="20.7" cy="7.5" rx="3.3" ry="4.6" transform="rotate(6 20.7 7.5)" />
    <path d="M12.5 23q3.5-4.5 7 0" stroke={POP} strokeWidth="2.4" {...line} />
  </Obj>
);

/** Plants and garden: a potted plant. */
export const PlantObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 20V9" stroke={INK} strokeWidth="2.2" {...line} />
    <path d="M16 16Q4 16 4.5 5 15.5 5 16 16Z" fill="#5fb246" />
    <path d="M16 13Q16 3 27.5 2.5 28 13 16 13Z" fill="#418f33" />
    <path d="M8 21h16l-2 8q-.4 1.5-2 1.5h-8q-1.6 0-2-1.5Z" />
    <path d="M20 21h4l-2 8q-.4 1.5-2 1.5h-2Z" {...shade} />
    <rect x="6" y="18.5" width="20" height="4" rx="1.5" fill={POP} />
  </Obj>
);

/** Insurance and rainy days: an umbrella. */
export const UmbrellaObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M16 15v11.5q0 3.5-3.3 3.5t-3.3-3" stroke={INK} strokeWidth="2.5" {...line} />
    <path d="M16 1.5v4" stroke={INK} strokeWidth="2.5" {...line} />
    <path d="M2 17.5Q2.5 4 16 4t14 13.5q-2.3-2.5-4.7 0-2.3-2.5-4.6 0-2.4-2.5-4.7 0-2.3-2.5-4.7 0-2.3-2.5-4.6 0-2.4-2.5-4.7 0Z" />
    <path d="M16 4q5.5 4 4.7 13.5-2.4-2.5-4.7 0-2.3-2.5-4.7 0Q10.5 8 16 4Z" fill={POP} />
  </Obj>
);

/** Letting an IOU go: a balloon drifting off with its string loose. */
export const BalloonObject = (p: ObjectProps) => (
  <Obj {...p}>
    <path d="M17 22.5q-4 2.5 0 4.5t-1 4" stroke="currentColor" strokeWidth="1.9" {...line} />
    <path d="m17 19.5 3.3 4.5h-6.6Z" />
    <path d="M17 1q9 0 9 9.5 0 7-9 11-9-4-9-11Q8 1 17 1Z" />
    <path d="M20 1.5q6 1.5 6 9 0 7-9 11Q24 12 20 1.5Z" {...shade} />
    <path d="M11.8 10.5q0-4.5 3.5-5.7" stroke={CUT} strokeWidth="2.2" {...line} />
  </Obj>
);
