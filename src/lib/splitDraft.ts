// What the split editor holds on screen, and how it becomes exact paise amounts.

import { ME, newId, type Dish, type Split, type SplitMode, type Trip, type Who } from '../db';
import { formatINR, parseINR, parseSum, toInputString } from './money';
import { distribute, settleSplit, shareRestEqually, type Portion, type SplitOutcome } from './split';

export interface SplitDraft {
  payers: Who[];
  payerAmounts: Record<Who, string>;
  participants: Who[];
  mode: SplitMode;
  exact: Record<Who, string>;
  weights: Record<Who, number>;
  dishes: DishDraft[];
  /** Share what isn't on a dish (tax, tip, delivery) or a discount. */
  spreadRest: boolean;
  /** Share it equally instead of by what each person ordered. */
  restBy?: 'equal';
}

export interface DishDraft extends Dish {
  id: string;
}

export const newDish = (who: Who[]): DishDraft => ({ id: newId(), name: '', price: '', who: [...who] });

export const dishTotal = (dishes: Dish[]): number => dishes.reduce((s, d) => s + (parseSum(d.price) ?? 0), 0);

export function everyone(trip: Trip): Who[] {
  return [ME, ...trip.people.map((p) => p.id)];
}

export function newDraft(trip: Trip): SplitDraft {
  return { payers: [ME], payerAmounts: {}, participants: everyone(trip), mode: 'equal', exact: {}, weights: {}, dishes: [], spreadRest: false };
}

export function draftFromSplit(split: Split): SplitDraft {
  return {
    payers: split.payers.map((p) => p.who),
    payerAmounts: Object.fromEntries(split.payers.map((p) => [p.who, toInputString(p.amount)])),
    participants: split.shares.map((s) => s.who),
    mode: split.mode,
    exact: Object.fromEntries(split.shares.map((s) => [s.who, split.typed?.[s.who] ?? toInputString(s.amount)])),
    weights: split.weights ?? {},
    dishes: (split.dishes ?? []).map((d) => ({ ...d, id: newId() })),
    spreadRest: split.spreadRest ?? false,
    restBy: split.restBy,
  };
}

export interface BuiltSplit {
  split?: Split;
  outcome?: SplitOutcome;
  error?: string;
  payersLeft: number;
  sharesLeft: number;
  shares: Portion[];
  /** Dishes mode: what each person had, and their part of its price. */
  dishParts?: Map<Who, { name: string; amount: number }[]>;
}

/** What's missing from the dishes, if anything. */
function checkDishes(d: SplitDraft): string | undefined {
  if (d.dishes.length === 0) return 'Add the first dish.';
  for (const [i, dish] of d.dishes.entries()) {
    const name = dish.name.trim() || `Dish ${i + 1}`;
    if (!parseSum(dish.price)) return `Enter the price of ${name}.`;
    if (!d.participants.some((w) => dish.who.includes(w))) return `Tap who had ${name}.`;
  }
  return undefined;
}

/** Turns what's on screen into exact paise amounts, or says what's missing. */
export function buildSplit(total: number | null, d: SplitDraft): BuiltSplit {
  const t = total ?? 0;
  const payers: Portion[] =
    d.payers.length === 1 ? [{ who: d.payers[0], amount: t }] : d.payers.map((w) => ({ who: w, amount: parseINR(d.payerAmounts[w] ?? '') ?? 0 }));

  let shares: Portion[];
  let dishParts: BuiltSplit['dishParts'];
  if (d.mode === 'equal') {
    const parts = distribute(t, d.participants.map(() => 1));
    shares = d.participants.map((w, i) => ({ who: w, amount: parts[i] }));
  } else if (d.mode === 'shares') {
    const parts = distribute(t, d.participants.map((w) => d.weights[w] ?? 1));
    shares = d.participants.map((w, i) => ({ who: w, amount: parts[i] }));
  } else if (d.mode === 'dishes') {
    dishParts = new Map();
    const sums = new Map<Who, number>();
    d.dishes.forEach((dish, i) => {
      const had = d.participants.filter((w) => dish.who.includes(w));
      const parts = distribute(parseSum(dish.price) ?? 0, had.map(() => 1));
      had.forEach((w, k) => {
        sums.set(w, (sums.get(w) ?? 0) + parts[k]);
        dishParts!.set(w, [...(dishParts!.get(w) ?? []), { name: dish.name.trim() || `Dish ${i + 1}`, amount: parts[k] }]);
      });
    });
    const eaten = d.participants.map((w) => sums.get(w) ?? 0);
    const amounts = d.spreadRest && t > 0 && t !== dishTotal(d.dishes) ? (d.restBy === 'equal' ? shareRestEqually(t, eaten) : distribute(t, eaten)) : eaten;
    shares = d.participants.map((w, i) => ({ who: w, amount: amounts[i] }));
  } else {
    shares = d.participants.map((w) => ({ who: w, amount: parseSum(d.exact[w] ?? '') ?? 0 }));
  }

  const payersLeft = t - payers.reduce((s, p) => s + p.amount, 0);
  const sharesLeft = t - shares.reduce((s, p) => s + p.amount, 0);

  let error: string | undefined;
  const dishProblem = d.mode === 'dishes' ? checkDishes(d) : undefined;
  if (dishProblem) error = dishProblem;
  else if (!t) error = 'Enter the total bill.';
  else if (d.payers.length === 0) error = 'Pick who paid.';
  else if (d.participants.length === 0) error = 'Pick who it was for.';
  else if (payersLeft !== 0) error = payersLeft > 0 ? `Payers are ${formatINR(payersLeft)} short of the bill.` : `Payers add up to ${formatINR(-payersLeft)} more than the bill.`;
  else if (sharesLeft !== 0) error = sharesLeft > 0 ? `${formatINR(sharesLeft)} of the bill isn't ${d.mode === 'dishes' ? 'on a dish' : 'assigned'} yet.` : `${d.mode === 'dishes' ? 'Dishes' : 'Shares'} add up to ${formatINR(-sharesLeft)} more than the bill.`;

  if (error) return { error, payersLeft, sharesLeft, shares, dishParts };
  const split: Split = {
    total: t,
    payers: payers.filter((p) => p.amount > 0),
    shares: shares.filter((s) => s.amount > 0),
    mode: d.mode,
    weights: d.mode === 'shares' ? Object.fromEntries(d.participants.map((w) => [w, d.weights[w] ?? 1])) : undefined,
    ...(d.mode === 'exact' ? { typed: Object.fromEntries(d.participants.filter((w) => (d.exact[w] ?? '').includes('+')).map((w) => [w, d.exact[w]])) } : {}),
    ...(d.mode === 'dishes' ? { dishes: d.dishes.map(({ name, price, who }) => ({ name: name.trim(), price, who: who.filter((w) => d.participants.includes(w)) })), spreadRest: d.spreadRest, restBy: d.restBy } : {}),
  };
  return { split, outcome: settleSplit(split.payers, split.shares), payersLeft, sharesLeft, shares, dishParts };
}

