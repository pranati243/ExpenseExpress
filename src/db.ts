import Dexie, { type EntityTable } from 'dexie';
import { cashInHand, currentBalance } from './lib/balance';
import { todayISO } from './lib/dates';
import { jarMoney } from './lib/jars';
import { DEFAULT_SUBTYPES, type CategoryId, type IconName } from './lib/categories';

export type WalletKind = 'cash' | 'card' | 'upi' | 'other';

export interface Wallet {
  id: string;
  name: string;
  kind: WalletKind;
  /** Money you started the trip with in this wallet, in paise. */
  starting: number;
}

export interface Person {
  id: string;
  name: string;
}

export type TravelMode = 'plane' | 'train' | 'car' | 'bus';

export interface Trip {
  id: string;
  name: string;
  from: string;
  to: string;
  startDate: string;
  endDate: string;
  /** Planned spend in paise. 0 means no budget set. */
  budget: number;
  wallets: Wallet[];
  /** Travel buddies, used by splits and IOUs. */
  people: Person[];
  /** How you're getting there; only changes the icon. Older trips have none and show a plane. */
  mode?: TravelMode;
  /** A piggy bank paying for this trip: trip spends use up its money before your free money. */
  fundJarId?: string;
  createdAt: number;
}

export type Phase = 'pre' | 'during' | 'post';

/** 'me' or a Person id. */
export type Who = string;
export const ME: Who = 'me';

export type SplitMode = 'equal' | 'exact' | 'shares' | 'dishes';

/** One dish on a bill split by dish. */
export interface Dish {
  name: string;
  /** What was typed, so 120+80 can be edited again. */
  price: string;
  who: Who[];
}

export interface Split {
  /** Whole bill in paise. */
  total: number;
  /** Who put money in, and how much. Sums to total. */
  payers: { who: Who; amount: number }[];
  /** Whose spending it was, and how much. Sums to total. */
  shares: { who: Who; amount: number }[];
  mode: SplitMode;
  /** Share weights, kept so the shares mode can be re-edited. */
  weights?: Record<Who, number>;
  /** Exact amounts as typed (20+50), so they can be edited again. */
  typed?: Record<Who, string>;
  /** Dishes mode: what was ordered, and whether the rest of the bill was shared as tax, tip or a discount. */
  dishes?: Dish[];
  spreadRest?: boolean;
  /** How the rest was shared; by what each person ordered when not set. */
  restBy?: 'equal';
}

/** How a general (non-trip) spend was paid. All of them come out of your one account. */
export type PayMethod = 'cash' | 'upi' | 'card';

export interface Expense {
  id: string;
  /** Set for trip spends; empty for everyday spends. */
  tripId?: string;
  /**
   * What counts as your spending right now, in paise.
   * For a split this is your share minus whatever you still owe on it;
   * that part is added when you settle the IOU.
   */
  amount: number;
  /** Money that left your wallet for this entry. Defaults to amount when not set. */
  paid?: number;
  category: CategoryId;
  date: string;
  /** Set only when you override the phase worked out from the date. */
  phaseOverride?: Phase;
  note: string;
  walletId?: string;
  /** Optional kind of spend inside the category, e.g. Fuel inside Transport. */
  subtypeId?: string;
  /** Present when the bill was shared with buddies. */
  split?: Split;
  /** Present when this entry is a repayment of an "I owe" IOU. */
  iouId?: string;
  /** Money you paid for someone and then let go, which makes it your own spending. */
  letGo?: boolean;
  /** Everyday spends: how you paid. */
  method?: PayMethod;
  /** Set when an autopay created this entry. */
  recurringId?: string;
  /** Happened before setup and was already in the balance you typed in, so it doesn't move it again. */
  inStart?: boolean;
  /** Bought with money saved in a jar: moves the balance, but stays out of monthly spending and the limit. */
  fromJarId?: string;
  createdAt: number;
}

/** Someone you split everyday bills with or lend to (trip buddies live on each trip). */
export interface Friend extends Person {
  createdAt: number;
}

export type JarKind = 'wish' | 'piggy';

/** Money set aside inside your one account: a wishlist item or a long-term piggy bank. */
export interface Jar {
  id: string;
  kind: JarKind;
  name: string;
  /** Price (wishlist) or goal (piggy bank) in paise; a piggy bank may have none. */
  target?: number;
  /** Piggy banks: when you'd like to reach the goal. */
  targetDate?: string;
  icon: IconName;
  /** When a wishlist item was bought. */
  doneAt?: number;
  createdAt: number;
}

/** Money put into (+) or taken out of (−) a jar. */
export interface JarMove {
  id: string;
  jarId: string;
  amount: number;
  date: string;
  note: string;
  /** Set when this came from splitting a month's savings, so that month shows as split. */
  periodStart?: string;
  /** Set when the money went on buying the item. */
  expenseId?: string;
  createdAt: number;
}

/** Money put into (+) or taken out of (−) the secret purse. */
export interface PurseMove {
  id: string;
  amount: number;
  date: string;
  note: string;
  createdAt: number;
}

/** You, and the starting point of your balance. One row, id 'me'. */
export interface Profile {
  id: 'me';
  name: string;
  /** What you said you had when you set the app up, in paise. */
  startBalance: number;
  /** When setup happened. Entries created after this move the balance; older ones were already in it. */
  setupAt: number;
  setupDate: string;
  /** Set once you track cash. Only entries logged after `since` move it; earlier ones all came from the bank side. */
  cash?: { start: number; since: number };
  /** Emergency money, deliberately left out of every total. */
  purse?: PurseMove[];
  /** Day of the month your money arrives; months run from this day to the day before it. */
  payday: number;
  /** Most you want to spend on everyday things in a month (trips not included), in paise. */
  spendLimit?: number;
}

/** Money that came in. */
export interface Income {
  id: string;
  amount: number;
  date: string;
  /** Allowance, stipend, salary, gift, refund... */
  source: string;
  note: string;
  recurringId?: string;
  /** Came in before setup and was already in the balance you typed in. */
  inStart?: boolean;
  /** A correction you made with "Set my balance"; moves the balance but isn't income. Can be negative. */
  adjustment?: boolean;
  /** Where it went; the bank when not set. */
  pocket?: 'cash';
  /** Money moved between bank and cash. Always an adjustment too, so it's never income. */
  transfer?: 'toCash' | 'toBank';
  createdAt: number;
}

export type RecurringKind = 'in' | 'out';

/** Something that repeats every month on a set day: your income, or an autopay. */
export interface Recurring {
  id: string;
  kind: RecurringKind;
  label: string;
  amount: number;
  /** 1–31; months shorter than this use their last day. */
  dayOfMonth: number;
  /** First date it may happen on. */
  startDate: string;
  endDate?: string;
  /** Last date already handled, so nothing is added twice. */
  lastRunDate?: string;
  paused?: boolean;
  /** Money in only. */
  source?: string;
  /** Autopay only. */
  category?: CategoryId;
  subtypeId?: string;
  method?: PayMethod;
  createdAt: number;
}

export type IouDirection = 'iOwe' | 'owesMe';

export interface IouPayment {
  id: string;
  amount: number;
  date: string;
  /** Wallet the money went out of (I owe) or into (owes me). Empty when offset against the other way. */
  walletId?: string;
  /** For "I owe": the expense this payment created. */
  expenseId?: string;
  /** When it was recorded. Older payments don't have it. */
  at?: number;
  /** Nobody paid: whoever was owed let it go. Always an offset too, as no money moves. */
  letGo?: boolean;
  /** Settled by cancelling out against money owed the other way, so no cash moved. */
  offset?: boolean;
}

export interface Iou {
  id: string;
  /** Set for trip IOUs; empty for everyday ones with friends. */
  tripId?: string;
  personId: string;
  direction: IouDirection;
  amount: number;
  reason: string;
  /** Category the repayment expense is filed under (I owe only). */
  category: CategoryId;
  date: string;
  /** Set when the IOU was created by splitting an expense. */
  sourceExpenseId?: string;
  payments: IouPayment[];
  createdAt: number;
}

/** A category you made, or your changes to a built-in one (same id as the built-in). */
export interface StoredCategory {
  id: string;
  label: string;
  color: string;
  icon: IconName;
  /** Removed from the pickers. A row with a built-in id stores your changes to that built-in. */
  hidden?: boolean;
  createdAt: number;
}

/** A type inside a category. The Transport defaults are seeded here so they can be renamed or deleted too. */
export interface StoredSubtype {
  id: string;
  categoryId: CategoryId;
  label: string;
  icon: IconName;
  createdAt: number;
}

const seedSubtypes = (): StoredSubtype[] => DEFAULT_SUBTYPES.map((t, i) => ({ ...t, createdAt: i }));

export const db = new Dexie('ExpenseExpress') as Dexie & {
  trips: EntityTable<Trip, 'id'>;
  expenses: EntityTable<Expense, 'id'>;
  ious: EntityTable<Iou, 'id'>;
  categories: EntityTable<StoredCategory, 'id'>;
  subtypes: EntityTable<StoredSubtype, 'id'>;
  profile: EntityTable<Profile, 'id'>;
  incomes: EntityTable<Income, 'id'>;
  recurring: EntityTable<Recurring, 'id'>;
  jars: EntityTable<Jar, 'id'>;
  jarMoves: EntityTable<JarMove, 'id'>;
  friends: EntityTable<Friend, 'id'>;
};

db.version(1).stores({
  trips: 'id, createdAt',
  expenses: 'id, tripId, date, [tripId+date]',
});

db.version(2).stores({
  trips: 'id, createdAt',
  expenses: 'id, tripId, date, [tripId+date], iouId',
  ious: 'id, tripId, personId, sourceExpenseId',
});

db.version(3).stores({
  trips: 'id, createdAt',
  expenses: 'id, tripId, date, [tripId+date], iouId, category',
  ious: 'id, tripId, personId, sourceExpenseId, category',
  categories: 'id, createdAt',
});

db.version(4)
  .stores({
    trips: 'id, createdAt',
    expenses: 'id, tripId, date, [tripId+date], iouId, category, subtypeId',
    ious: 'id, tripId, personId, sourceExpenseId, category',
    categories: 'id, createdAt',
    subtypes: 'id, categoryId, createdAt',
  })
  // Existing installs get the Transport types once, on upgrade.
  .upgrade((tx) => tx.table('subtypes').bulkPut(seedSubtypes()));

db.version(5)
  .stores({
    trips: 'id, createdAt',
    expenses: 'id, tripId, date, [tripId+date], iouId, category, subtypeId, createdAt, recurringId',
    ious: 'id, tripId, personId, sourceExpenseId, category',
    categories: 'id, createdAt',
    subtypes: 'id, categoryId, createdAt',
    profile: 'id',
    incomes: 'id, date, createdAt, recurringId',
    recurring: 'id, kind, createdAt',
  })
  // Upgrading straight from version 3 or older skips version 4's step, so make sure the types exist.
  .upgrade(async (tx) => {
    if ((await tx.table('subtypes').count()) === 0) await tx.table('subtypes').bulkPut(seedSubtypes());
  });

db.version(6).stores({
  trips: 'id, createdAt',
  expenses: 'id, tripId, date, [tripId+date], iouId, category, subtypeId, createdAt, recurringId, fromJarId',
  ious: 'id, tripId, personId, sourceExpenseId, category',
  categories: 'id, createdAt',
  subtypes: 'id, categoryId, createdAt',
  profile: 'id',
  incomes: 'id, date, createdAt, recurringId',
  recurring: 'id, kind, createdAt',
  jars: 'id, kind, createdAt',
  jarMoves: 'id, jarId, date, periodStart',
});

db.version(7).stores({
  trips: 'id, createdAt',
  expenses: 'id, tripId, date, [tripId+date], iouId, category, subtypeId, createdAt, recurringId, fromJarId',
  ious: 'id, tripId, personId, sourceExpenseId, category',
  categories: 'id, createdAt',
  subtypes: 'id, categoryId, createdAt',
  profile: 'id',
  incomes: 'id, date, createdAt, recurringId',
  recurring: 'id, kind, createdAt',
  jars: 'id, kind, createdAt',
  jarMoves: 'id, jarId, date, periodStart',
  friends: 'id, createdAt',
});

// Fresh installs get them when the database is first created.
db.on('populate', (tx) => {
  tx.table('subtypes').bulkAdd(seedSubtypes());
});

/** crypto.randomUUID needs a secure context, which a phone on the laptop's LAN address is not. */
export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto && globalThis.isSecureContext) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/**
 * Deletes a trip with its spends and IOUs. The money was still spent, so your balance and
 * the piggy bank that paid for it stay as they are.
 */
export async function deleteTrip(tripId: string): Promise<void> {
  await db.transaction('rw', [db.trips, db.expenses, db.ious, db.incomes, db.profile, db.jarMoves], async () => {
    const trip = await db.trips.get(tripId);
    const figures = async () => {
      const [profile, expenses, incomes, ious, moves, trips] = await Promise.all([db.profile.get('me'), db.expenses.toArray(), db.incomes.toArray(), db.ious.toArray(), db.jarMoves.toArray(), db.trips.toArray()]);
      return {
        balance: profile ? currentBalance(profile, expenses, incomes, ious) : null,
        cash: profile ? (cashInHand(profile, expenses, incomes, ious, trips) ?? 0) : 0,
        inJar: trip?.fundJarId ? (jarMoney(moves, trips, expenses).get(trip.fundJarId) ?? 0) : 0,
      };
    };
    const before = await figures();
    await db.expenses.where('tripId').equals(tripId).delete();
    await db.ious.where('tripId').equals(tripId).delete();
    await db.trips.delete(tripId);
    const after = await figures();

    const now = Date.now();
    if (before.balance !== null && after.balance !== null) {
      const fix = { date: todayISO(), source: 'adjust', note: `Deleted trip: ${trip?.name ?? ''}`, adjustment: true, createdAt: now };
      const cash = before.cash - after.cash;
      const bank = before.balance - after.balance - cash;
      if (bank) await db.incomes.add({ ...fix, id: newId(), amount: bank });
      if (cash) await db.incomes.add({ ...fix, id: newId(), amount: cash, pocket: 'cash' });
    }
    if (trip?.fundJarId && after.inJar !== before.inJar) {
      await db.jarMoves.add({ id: newId(), jarId: trip.fundJarId, amount: before.inJar - after.inJar, date: todayISO(), note: `Spent on ${trip.name}`, createdAt: now });
    }
  });
}

/** Ask the browser not to evict our data under storage pressure. Best effort. */
export function requestPersistentStorage(): void {
  navigator.storage?.persist?.().catch(() => {});
}
