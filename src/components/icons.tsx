import type { SVGProps } from 'react';
import type { IconName } from '../lib/categories';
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

/* Extra icons offered for your own categories */

const GiftIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="9" width="17" height="11.5" rx="1.5" />
    <path d="M2.5 9h19M12 9v11.5" />
    <path d="M12 9C10 5 6.5 4.5 6.5 6.8 6.5 8.5 9.5 9 12 9Zm0 0c2-4 5.5-4.5 5.5-2.2C17.5 8.5 14.5 9 12 9Z" />
  </Svg>
);

const HealthIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="6" width="17" height="14" rx="2" />
    <path d="M9 6V4h6v2M12 10v6M9 13h6" />
  </Svg>
);

const CameraIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.5l1.5-2.5h6L16.5 7H19a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-10Z" />
    <circle cx="12" cy="13" r="3.5" />
  </Svg>
);

const FuelIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.5 20.5V5A1.5 1.5 0 0 1 6 3.5h7A1.5 1.5 0 0 1 14.5 5v15.5M3 20.5h13" />
    <path d="M7 7h5v4H7zM14.5 9.5h2a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 0 3 0V8l-2.5-2.5" />
  </Svg>
);

const CoffeeIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 9h12v5.5A5.5 5.5 0 0 1 10.5 20h-1A5.5 5.5 0 0 1 4 14.5V9Z" />
    <path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3" />
  </Svg>
);

const BoatIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 15h18l-2.5 4.5h-13L3 15Z" />
    <path d="M12 3.5V15M12 4.5l6 8.5h-6M12 7l-4.5 6H12" />
  </Svg>
);

const PhoneIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
    <path d="M10.5 18.5h3M9.5 7.5h5v5h-5z" />
  </Svg>
);

const ReceiptIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5.5 3h13v18l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5L5.5 21V3Z" />
    <path d="M9 8h6M9 11.5h6M9 15h3.5" />
  </Svg>
);

/* ---------- Travel modes (side-on, facing right) ---------- */

export const TrainIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.5 16V8.2A2.2 2.2 0 0 1 4.7 6H15c3.2 0 5.8 3.6 6.5 7.5V16H2.5Z" />
    <path d="M5.5 9h3v3h-3zM11 9h3v3h-3zM17 9.2c1 .8 1.8 1.8 2.3 2.8H17V9.2Z" />
    <circle cx="7" cy="18.2" r="1.4" />
    <circle cx="16" cy="18.2" r="1.4" />
    <path d="M1.5 21h21" />
  </Svg>
);

export const CarIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5.3 16.5H3v-3.3c0-.7.4-1.3 1-1.5l2.4-1 2.1-3.2a2 2 0 0 1 1.7-.9h4.3a2 2 0 0 1 1.6.8l2.5 3.3 1.8.5c.9.3 1.6 1.1 1.6 2.1v3.2h-2.3M9.7 16.5h5.6" />
    <path d="M7 10.6h11" />
    <circle cx="7.5" cy="16.5" r="2.2" />
    <circle cx="17.5" cy="16.5" r="2.2" />
  </Svg>
);

export const BusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 17H3.8A1.3 1.3 0 0 1 2.5 15.7V7A1.5 1.5 0 0 1 4 5.5h14.5c1.6 0 3 1.4 3 3v7.2a1.3 1.3 0 0 1-1.3 1.3H19M9 17h6" />
    <path d="M2.5 11.2h19M7.5 5.5v5.7M12.5 5.5v5.7M17.5 5.5v5.7" />
    <circle cx="7" cy="17.3" r="1.9" />
    <circle cx="17" cy="17.3" r="1.9" />
  </Svg>
);

/** The vehicle for a trip. The plane flies tilted up; the ground ones sit level. */
export function TravelIcon({ mode, ...p }: IconProps & { mode?: string }) {
  if (mode === 'train') return <TrainIcon {...p} />;
  if (mode === 'car') return <CarIcon {...p} />;
  if (mode === 'bus') return <BusIcon {...p} />;
  return <PlaneIcon {...p} className={`${p.className ?? ''} tilt`.trim()} />;
}

/** Transport as a whole: two stops joined by a winding route. */
const RouteIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="6" cy="6" r="2.2" />
    <path d="M18 21s4-4.2 4-7a4 4 0 0 0-8 0c0 2.8 4 7 4 7Z" />
    <circle cx="18" cy="14" r="1.2" />
    <path d="M6 8.5v3a3 3 0 0 0 3 3h1.5a2.5 2.5 0 0 1 0 5H8" strokeDasharray="2 2.2" />
  </Svg>
);

const TaxiIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5.3 17H3v-3.6c0-.8.5-1.5 1.2-1.8l1.5-.6 1.8-3.4A2 2 0 0 1 9.3 6.5h5.4a2 2 0 0 1 1.8 1.1l1.8 3.4 1.5.6c.7.3 1.2 1 1.2 1.8V17h-2.3M9.7 17h4.6" />
    <path d="M10 6.5V4.2h4v2.3M6.2 11h11.6" />
    <circle cx="7.5" cy="17" r="2.2" />
    <circle cx="16.5" cy="17" r="2.2" />
  </Svg>
);

/** Auto-rickshaw, side-on. */
const AutoIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.5 16.5H3V9.5C3 7 5 5 7.5 5h7c2 0 3.3 1.3 3.8 3l1.7 5.5h1.5v3h-2.3M7.9 16.5h7.6" />
    <path d="M3 10h9.5V5.2M12.5 10l5.6 3.5" />
    <circle cx="6.2" cy="17" r="1.8" />
    <circle cx="17.3" cy="17" r="1.8" />
  </Svg>
);

/** Scooter. */
const BikeIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="5.5" cy="17" r="2.5" />
    <circle cx="18.5" cy="17" r="2.5" />
    <path d="M8 17h6.5l2-7.5H19M16.5 9.5 15 6h-2.5M3.5 13.5h6l2 3.5" />
  </Svg>
);

const ParkingIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
    <path d="M9.5 17V7.5h3.3a2.8 2.8 0 0 1 0 5.6H9.5" />
  </Svg>
);

const BankIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 9.5 12 4l9 5.5H3Z" />
    <path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18M4 17.5h16" />
  </Svg>
);

const BriefcaseIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M3 12.5h18M11 12.5v2h2v-2" />
  </Svg>
);

const RefundIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 9h11a5 5 0 0 1 0 10h-4" />
    <path d="m8 5-4 4 4 4" />
  </Svg>
);

const CATEGORY_ICON: Record<IconName, (p: IconProps) => React.JSX.Element> = {
  // Defined with the wallet icons further down; wrapped so it is looked up when drawn.
  pouch: (p) => <PouchIcon {...p} />,
  bank: BankIcon,
  briefcase: BriefcaseIcon,
  refund: RefundIcon,
  transport: RouteIcon,
  plane: PlaneIcon,
  train: TrainIcon,
  bus: BusIcon,
  car: CarIcon,
  taxi: TaxiIcon,
  auto: AutoIcon,
  bike: BikeIcon,
  parking: ParkingIcon,
  stay: BedIcon,
  food: BowlIcon,
  activities: TicketIcon,
  shopping: BagIcon,
  docs: PassportIcon,
  gear: BackpackIcon,
  misc: TagIcon,
  gift: GiftIcon,
  health: HealthIcon,
  camera: CameraIcon,
  fuel: FuelIcon,
  coffee: CoffeeIcon,
  boat: BoatIcon,
  phone: PhoneIcon,
  receipt: ReceiptIcon,
};

export function CategoryIcon({ icon, ...p }: IconProps & { icon: IconName }) {
  const Icon = CATEGORY_ICON[icon] ?? TagIcon;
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
