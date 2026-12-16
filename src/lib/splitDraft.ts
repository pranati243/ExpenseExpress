// What the split editor holds on screen, and how it becomes exact paise amounts.

import { ME, type Split, type SplitMode, type Trip, type Who } from '../db';
import { formatINR, parseINR, toInputString } from './money';
import { distribute, settleSplit, type Portion, type SplitOutcome } from './split';

export interface SplitDraft {
  payers: Who[];
  payerAmounts: Record<Who, string>;
  participants: Who[];
  mode: SplitMode;
  exact: Record<Who, string>;
  weights: Record<Who, number>;
}

export function everyone(trip: Trip): Who[] {
  return [ME, ...trip.people.map((p) => p.id)];
}

export function newDraft(trip: Trip): SplitDraft {
  return { payers: [ME], payerAmounts: {}, participants: everyone(trip), mode: 'equal', exact: {}, weights: {} };
}

export function draftFromSplit(split: Split): SplitDraft {
  return {
    payers: split.payers.map((p) => p.who),
    payerAmounts: Object.fromEntries(split.payers.map((p) => [p.who, toInputString(p.amount)])),
    participants: split.shares.map((s) => s.who),
    mode: split.mode,
    exact: Object.fromEntries(split.shares.map((s) => [s.who, toInputString(s.amount)])),
    weights: split.weights ?? {},
  };
}

export interface BuiltSplit {
  split?: Split;
  outcome?: SplitOutcome;
  error?: string;
  payersLeft: number;
  sharesLeft: number;
  shares: Portion[];
}

/** Turns what's on screen into exact paise amounts, or says what's missing. */
export function buildSplit(total: number | null, d: SplitDraft): BuiltSplit {
  const t = total ?? 0;
  const payers: Portion[] =
    d.payers.length === 1 ? [{ who: d.payers[0], amount: t }] : d.payers.map((w) => ({ who: w, amount: parseINR(d.payerAmounts[w] ?? '') ?? 0 }));

  let shares: Portion[];
  if (d.mode === 'equal') {
    const parts = distribute(t, d.participants.map(() => 1));
    shares = d.participants.map((w, i) => ({ who: w, amount: parts[i] }));
  } else if (d.mode === 'shares') {
    const parts = distribute(t, d.participants.map((w) => d.weights[w] ?? 1));
    shares = d.participants.map((w, i) => ({ who: w, amount: parts[i] }));
  } else {
    shares = d.participants.map((w) => ({ who: w, amount: parseINR(d.exact[w] ?? '') ?? 0 }));
  }

  const payersLeft = t - payers.reduce((s, p) => s + p.amount, 0);
  const sharesLeft = t - shares.reduce((s, p) => s + p.amount, 0);

  let error: string | undefined;
  if (!t) error = 'Enter the total bill.';
  else if (d.payers.length === 0) error = 'Pick who paid.';
  else if (d.participants.length === 0) error = 'Pick who it was for.';
  else if (payersLeft !== 0) error = payersLeft > 0 ? `Payers are ${formatINR(payersLeft)} short of the bill.` : `Payers add up to ${formatINR(-payersLeft)} more than the bill.`;
  else if (sharesLeft !== 0) error = sharesLeft > 0 ? `${formatINR(sharesLeft)} of the bill isn't assigned yet.` : `Shares add up to ${formatINR(-sharesLeft)} more than the bill.`;

  if (error) return { error, payersLeft, sharesLeft, shares };
  const split: Split = {
    total: t,
    payers: payers.filter((p) => p.amount > 0),
    shares: shares.filter((s) => s.amount > 0),
    mode: d.mode,
    weights: d.mode === 'shares' ? Object.fromEntries(d.participants.map((w) => [w, d.weights[w] ?? 1])) : undefined,
  };
  return { split, outcome: settleSplit(split.payers, split.shares), payersLeft, sharesLeft, shares };
}

