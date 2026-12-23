import { ME, type Who } from '../db';

export interface Portion {
  who: Who;
  amount: number;
}

/**
 * Split total paise by weights so the parts always add up exactly.
 * Leftover paise go to the largest fractional parts (then earliest in the list).
 */
export function distribute(total: number, weights: number[]): number[] {
  const sum = weights.reduce((s, w) => s + w, 0);
  if (sum <= 0 || total <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (total * w) / sum);
  const parts = raw.map(Math.floor);
  let left = total - parts.reduce((s, p) => s + p, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    parts[i] += 1;
    left -= 1;
  }
  return parts;
}

/**
 * Shares the gap between a bill and its dishes equally between everyone who had something.
 * A discount never takes anyone below zero; what they can't use goes to the others.
 */
export function shareRestEqually(total: number, eaten: number[]): number[] {
  const out = [...eaten];
  let rest = total - eaten.reduce((s, x) => s + x, 0);
  if (rest > 0) {
    const extra = distribute(rest, eaten.map((x) => (x > 0 ? 1 : 0)));
    return out.map((x, i) => x + extra[i]);
  }
  while (rest < 0 && out.some((x) => x > 0)) {
    const cut = distribute(-rest, out.map((x) => (x > 0 ? 1 : 0)));
    out.forEach((x, i) => {
      const c = Math.min(x, cut[i]);
      out[i] = x - c;
      rest += c;
    });
  }
  return out;
}

export interface SplitOutcome {
  myShare: number;
  myPaid: number;
  /** What counts as your spending now: your share, minus what you still owe on it. */
  counted: number;
  iOwe: { personId: string; amount: number }[];
  owedToMe: { personId: string; amount: number }[];
  /** Debts between other people. Shown for information; not tracked. */
  between: { from: Who; to: Who; amount: number }[];
}

/**
 * Works out who pays whom so everyone ends up having paid exactly their share.
 * Greedy matching of the biggest debtor with the biggest creditor keeps the number of IOUs small.
 */
export function settleSplit(payers: Portion[], shares: Portion[]): SplitOutcome {
  const net = new Map<Who, number>();
  for (const p of payers) net.set(p.who, (net.get(p.who) ?? 0) + p.amount);
  for (const s of shares) net.set(s.who, (net.get(s.who) ?? 0) - s.amount);

  const creditors = [...net].filter(([, v]) => v > 0).map(([who, v]) => ({ who, v }));
  const debtors = [...net].filter(([, v]) => v < 0).map(([who, v]) => ({ who, v: -v }));
  const byAmount = (a: { who: Who; v: number }, b: { who: Who; v: number }) => b.v - a.v || (a.who < b.who ? -1 : 1);
  creditors.sort(byAmount);
  debtors.sort(byAmount);

  const iOwe: SplitOutcome['iOwe'] = [];
  const owedToMe: SplitOutcome['owedToMe'] = [];
  const between: SplitOutcome['between'] = [];

  let c = 0;
  let d = 0;
  while (c < creditors.length && d < debtors.length) {
    const amount = Math.min(creditors[c].v, debtors[d].v);
    const from = debtors[d].who;
    const to = creditors[c].who;
    if (from === ME) iOwe.push({ personId: to, amount });
    else if (to === ME) owedToMe.push({ personId: from, amount });
    else between.push({ from, to, amount });
    creditors[c].v -= amount;
    debtors[d].v -= amount;
    if (creditors[c].v === 0) c++;
    if (debtors[d].v === 0) d++;
  }

  const myShare = shares.filter((s) => s.who === ME).reduce((s, p) => s + p.amount, 0);
  const myPaid = payers.filter((p) => p.who === ME).reduce((s, p) => s + p.amount, 0);
  const owed = iOwe.reduce((s, x) => s + x.amount, 0);

  return { myShare, myPaid, counted: myShare - owed, iOwe, owedToMe, between };
}
