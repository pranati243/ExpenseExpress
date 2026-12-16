import type { SVGProps } from 'react';
import type { CategoryId } from '../lib/categories';
import type { WalletKind } from '../db';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

/* ---------- Category icons ---------- */

export const PlaneIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10.2 13.8 4 12.2l1.4-1.4 7 .3 4.4-4.4c.9-.9 2.3-1 2.9-.4.6.6.5 2-.4 2.9l-4.4 4.4.3 7-1.4 1.4-1.6-6.2-3.2 3.2.3 2.3-1.1 1.1-1.5-3.2-3.2-1.5 1.1-1.1 2.3.3 3.2-3.2Z" />
  </Svg>
);

export const BedIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 18V6" />
    <path d="M3 14h18v4" />
    <path d="M21 14v-2.5A3.5 3.5 0 0 0 17.5 8H11v6" />
    <circle cx="7" cy="11" r="2" />
  </Svg>
);

export const BowlIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z" />
    <path d="M9 19.5h6" />
    <path d="M14 3.5 10.5 11" />
    <path d="M18 4.5 12.5 11" />
  </Svg>
);

export const TicketIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 1 0-4V6H3v2Z" />
    <path d="M14 6v2.5M14 11v2M14 15.5V18" />
  </Svg>
);

export const BagIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 8h14l-1 13H6L5 8Z" />
    <path d="M9 10V6a3 3 0 0 1 6 0v4" />
  </Svg>
);

export const PassportIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <circle cx="12" cy="10" r="3" />
    <path d="M9 10h6M12 7c-1 1-1 5 0 6M12 7c1 1 1 5 0 6" />
    <path d="M9 17h6" />
  </Svg>
);

export const BackpackIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 9a6 6 0 0 1 12 0v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9Z" />
    <path d="M9.5 3.5V3h5v.5" />
    <path d="M8.5 14h7v4h-7z" />
  </Svg>
);

export const TagIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 12V4.5A1.5 1.5 0 0 1 4.5 3H12l9 9-9 9-9-9Z" />
    <circle cx="7.5" cy="7.5" r="1.5" />
  </Svg>
);

const CATEGORY_ICON: Record<CategoryId, (p: IconProps) => React.JSX.Element> = {
  transport: PlaneIcon,
  stay: BedIcon,
  food: BowlIcon,
  activities: TicketIcon,
  shopping: BagIcon,
  docs: PassportIcon,
  gear: BackpackIcon,
  misc: TagIcon,
};

export function CategoryIcon({ id, ...p }: IconProps & { id: CategoryId }) {
  const Icon = CATEGORY_ICON[id] ?? TagIcon;
  return <Icon {...p} />;
}

/* ---------- Wallet icons ---------- */

export const CashIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="2.5" y="6" width="19" height="12" rx="1.5" />
    <circle cx="12" cy="12" r="2.6" />
    <path d="M6 9.5v5M18 9.5v5" />
  </Svg>
);

export const CardIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="2.5" y="5" width="19" height="14" rx="2" />
    <path d="M2.5 9.5h19M6 15h4" />
  </Svg>
);

export const PhonePayIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
    <path d="M10.5 18.5h3" />
    <path d="M10 8h4M10 10.5h4M12.5 8c1.5 0 1.5 2.5 0 2.5H10l3.5 3.5" />
  </Svg>
);

export const PouchIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8 6h8l-1.5 2.5C18 10 20 13 20 16a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5c0-3 2-6 5.5-7.5L8 6Z" />
    <path d="M9.5 8.5h5" />
  </Svg>
);

export function WalletIcon({ kind, ...p }: IconProps & { kind: WalletKind | string }) {
  if (kind === 'cash') return <CashIcon {...p} />;
  if (kind === 'card') return <CardIcon {...p} />;
  if (kind === 'upi') return <PhonePayIcon {...p} />;
  return <PouchIcon {...p} />;
}

/* ---------- UI icons ---------- */

export const PlusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const BackIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15 5 8 12l7 7" />
  </Svg>
);

export const PencilIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />
    <path d="m13.5 6.5 4 4" />
  </Svg>
);

export const TrashIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Svg>
);

export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);

export const CompassIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
  </Svg>
);

export const NoteIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 4h14v16H5z" />
    <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4" />
  </Svg>
);

/** The brand coin: a minted rupee with a ridged rim. Filled, not stroked. */
export function Coin({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#B8871B" />
      <circle cx="24" cy="24" r="20" fill="#E3B23C" />
      <circle cx="24" cy="24" r="16" fill="none" stroke="#B8871B" strokeWidth="1.4" strokeDasharray="1.6 2.2" />
      <circle cx="24" cy="24" r="13.5" fill="#EFC662" />
      <text
        x="24"
        y="30.5"
        textAnchor="middle"
        fontFamily="'Fraunces Variable', Georgia, serif"
        fontWeight="700"
        fontSize="18"
        fill="#8A6212"
      >
        ₹
      </text>
      <path d="M11 16a15 15 0 0 1 9-7" stroke="#FFF3CF" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".8" />
    </svg>
  );
}
