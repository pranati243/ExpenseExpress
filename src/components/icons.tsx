import type { SVGProps } from 'react';
import type { IconName } from '../lib/categories';
import type { WalletKind } from '../db';
import * as O from './objects';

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

/* ---------- Objects: spends, travel, wallets (drawn in objects.tsx) ---------- */

/** The vehicle for a trip. */
export function TravelIcon({ mode, ...p }: IconProps & { mode?: string }) {
  if (mode === 'train') return <O.TrainObject {...p} />;
  if (mode === 'car') return <O.CarObject {...p} />;
  if (mode === 'bus') return <O.BusObject {...p} />;
  return <O.PlaneObject {...p} />;
}

const CATEGORY_ICON: Record<IconName, (p: IconProps) => React.JSX.Element> = {
  pouch: O.PotliObject,
  bank: O.BankObject,
  briefcase: O.BriefcaseObject,
  refund: O.RefundObject,
  transport: O.MilestoneObject,
  plane: O.PlaneObject,
  train: O.TrainObject,
  bus: O.BusObject,
  car: O.CarObject,
  taxi: O.TaxiObject,
  auto: O.AutoObject,
  bike: O.ScooterObject,
  parking: O.ParkingObject,
  stay: O.BellObject,
  food: O.SamosaObject,
  activities: O.KiteObject,
  shopping: O.JholaObject,
  docs: O.PassportObject,
  gear: O.RucksackObject,
  misc: O.ButtonObject,
  gift: O.GiftObject,
  health: O.CapsuleObject,
  camera: O.CameraObject,
  fuel: O.FuelObject,
  coffee: O.ChaiObject,
  boat: O.BoatObject,
  phone: O.PhoneObject,
  receipt: O.ReceiptObject,
  home: O.HouseObject,
  basket: O.BasketObject,
  cake: O.CakeObject,
  shirt: O.ShirtObject,
  scissors: O.ScissorsObject,
  dumbbell: O.DumbbellObject,
  book: O.BookObject,
  gradcap: O.GradCapObject,
  laptop: O.LaptopObject,
  wifi: O.WifiObject,
  bulb: O.BulbObject,
  drop: O.DropObject,
  hammer: O.HammerObject,
  film: O.FilmObject,
  music: O.MusicObject,
  game: O.GameObject,
  cricket: O.CricketObject,
  heart: O.HeartObject,
  star: O.StarObject,
  paw: O.PawObject,
  plant: O.PlantObject,
  umbrella: O.UmbrellaObject,
  card: O.CardObject,
  jar: O.JarObject,
};

export function CategoryIcon({ icon, ...p }: IconProps & { icon: IconName }) {
  const Icon = CATEGORY_ICON[icon] ?? O.ButtonObject;
  return <Icon {...p} />;
}

export const BalloonIcon = O.BalloonObject;
export const CashIcon = O.CashObject;
export const CardIcon = O.CardObject;
export const PhonePayIcon = O.ScanObject;
export const PouchIcon = O.PotliObject;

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

export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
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
      <circle cx="24" cy="24" r="22" fill="#F0A90C" />
      <circle cx="24" cy="24" r="20" fill="#FFC928" />
      <circle cx="24" cy="24" r="16" fill="none" stroke="#141413" strokeWidth="1.4" strokeDasharray="1.6 2.2" />
      <circle cx="24" cy="24" r="13.5" fill="#FFD75E" />
      <text
        x="24"
        y="30.5"
        textAnchor="middle"
        fontFamily="'Schibsted Grotesk Variable', sans-serif"
        fontWeight="700"
        fontSize="18"
        fill="#141413"
      >
        ₹
      </text>
      <path d="M11 16a15 15 0 0 1 9-7" stroke="#FFF2C4" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".8" />
    </svg>
  );
}
