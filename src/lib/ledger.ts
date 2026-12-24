// Writes that touch expenses and IOUs together. Each runs in one transaction so the two never disagree.

import { CASH_WALLET } from './balance';
import { db, ME, newId, type Expense, type Iou, type IouPayment, type Jar, type JarMove, type Trip } from '../db';
import { purchaseMoves } from './jarStore';
import { settleSplit } from './split';
import { todayISO } from './dates';
import { formatINR } from './money';

export function paidOf(iou: Iou): number {
  return iou.payments.reduce((s, p) => s + p.amount, 0);
}

export function remainingOf(iou: Iou): number {
  return Math.max(0, iou.amount - paidOf(iou));
}

export function isSettled(iou: Iou): boolean {
  return remainingOf(iou) === 0;
}

export function personName(trip: Trip, personId: string): string {
  if (personId === 'me') return 'You';
  return trip.people.find((p) => p.id === personId)?.name ?? 'Someone';
}

export class LedgerError extends Error {}

/**
 * Saves an expense. For a split, also creates or updates the IOUs it implies
 * (one per person you owe or who owes you), linked back by sourceExpenseId.
 */
export async function saveExpense(trip: Trip, expense: Expense): Promise<void> {
  await db.transaction('rw', db.expenses, db.ious, async () => {
    const linked = await db.ious.where('sourceExpenseId').equals(expense.id).toArray();
    const outcome = expense.split ? settleSplit(expense.split.payers, expense.split.shares) : null;

    const record: Expense = outcome
      ? { ...expense, amount: outcome.counted, paid: outcome.myPaid, walletId: outcome.myPaid > 0 ? expense.walletId : undefined }
      : { ...expense, paid: undefined };
    await db.expenses.put(record);

    const wanted = outcome
      ? [
          ...outcome.iOwe.map((x) => ({ ...x, direction: 'iOwe' as const })),
          ...outcome.owedToMe.map((x) => ({ ...x, direction: 'owesMe' as const })),
        ]
      : [];

    const label = expense.note || 'Shared bill';
    const keep = new Set<string>();
    for (const w of wanted) {
      const existing = linked.find((i) => i.personId === w.personId && i.direction === w.direction);
      if (existing) {
        if (w.amount < paidOf(existing)) throw new LedgerError(`${personName(trip, w.personId)} has already settled more than the new amount. Undo that payment first.`);
        keep.add(existing.id);
        await db.ious.update(existing.id, { amount: w.amount, reason: label, category: expense.category, date: expense.date });
      } else {
        await db.ious.add({
          id: newId(),
          tripId: trip.id || undefined,
          personId: w.personId,
          direction: w.direction,
          amount: w.amount,
          reason: label,
          category: expense.category,
          date: expense.date,
          sourceExpenseId: expense.id,
          payments: [],
          createdAt: Date.now(),
        });
      }
    }
    for (const old of linked) {
      if (keep.has(old.id)) continue;
      if (old.payments.length) throw new LedgerError(`${personName(trip, old.personId)} has a payment recorded on this bill. Untick that IOU first, then delete the bill.`);
      await db.ious.delete(old.id);
    }
  });
}

/** Deletes an expense and any untouched IOUs it created. Refuses if one of those IOUs has payments. */
/** What a delete removed or changed, so it can be put back exactly. */
export interface DeleteSnapshot {
  expense: Expense;
  /** IOUs as they were before the delete (removed ones, or one whose payment was dropped). */
  ious: Iou[];
  /** The wishlist item this bought, and the jar money it used, as they were. */
  jar?: Jar;
  jarMoves?: JarMove[];
}

export async function deleteExpense(trip: Trip, expense: Expense): Promise<DeleteSnapshot> {
  return db.transaction('rw', [db.expenses, db.ious, db.jars, db.jarMoves], async () => {
    const current = (await db.expenses.get(expense.id)) ?? expense;
    if (expense.iouId) {
      const iou = await db.ious.get(expense.iouId);
      if (iou) {
        await db.ious.update(iou.id, { payments: iou.payments.filter((p) => p.expenseId !== expense.id) });
      }
      await db.expenses.delete(expense.id);
      return { expense: current, ious: iou ? [iou] : [] };
    }
    if (current.fromJarId) {
      // Back on the wishlist, with the money it had saved.
      const jar = await db.jars.get(current.fromJarId);
      const moves = await purchaseMoves(current.fromJarId, current.id);
      await db.jarMoves.bulkDelete(moves.map((m) => m.id));
      if (jar) await db.jars.update(jar.id, { doneAt: undefined });
      await db.expenses.delete(current.id);
      return { expense: current, ious: [], jar, jarMoves: moves };
    }
    const linked = await db.ious.where('sourceExpenseId').equals(expense.id).toArray();
    const settled = linked.find((i) => i.payments.length > 0);
    if (settled) throw new LedgerError(`${personName(trip, settled.personId)} has a payment recorded on this bill. Untick that IOU first, then delete the bill.`);
    await db.ious.bulkDelete(linked.map((i) => i.id));
    await db.expenses.delete(expense.id);
    return { expense: current, ious: linked };
  });
}

/** Puts back what deleteExpense removed. */
export async function restoreDeleted(snap: DeleteSnapshot): Promise<void> {
  await db.transaction('rw', [db.expenses, db.ious, db.jars, db.jarMoves], async () => {
    await db.expenses.put(snap.expense);
    await db.ious.bulkPut(snap.ious);
    if (snap.jar) await db.jars.put(snap.jar);
    if (snap.jarMoves) await db.jarMoves.bulkPut(snap.jarMoves);
  });
}

export async function saveIou(iou: Iou): Promise<void> {
  if (iou.amount < paidOf(iou)) throw new LedgerError('The amount is less than what has already been paid.');
  await db.ious.put(iou);
}

/**
 * You paid for something that was all theirs: logs the bill, so the money leaves your balance
 * without counting as your spending, and they owe you all of it. Also turns an IOU you already
 * noted into one, keeping anything they've paid back.
 */
export async function savePaidFor(trip: Trip, iou: Iou, walletId?: string): Promise<void> {
  if (iou.amount < paidOf(iou)) throw new LedgerError('The amount is less than what has already been paid.');
  const everyday = !trip.id;
  const expense: Expense = {
    id: newId(),
    tripId: trip.id || undefined,
    amount: iou.amount,
    category: iou.category,
    date: iou.date,
    note: iou.reason,
    split: { total: iou.amount, payers: [{ who: ME, amount: iou.amount }], shares: [{ who: iou.personId, amount: iou.amount }], mode: 'equal' },
    ...(everyday ? (walletId === CASH_WALLET ? { method: 'cash' as const } : {}) : { walletId }),
    createdAt: Date.now(),
  };
  await db.transaction('rw', db.expenses, db.ious, async () => {
    await db.ious.put({ ...iou, sourceExpenseId: expense.id });
    await saveExpense(trip, expense);
  });
}

/** Deletes a hand-made IOU along with any repayment expenses it created. Returns what's needed to undo it. */
export async function deleteIou(iou: Iou): Promise<() => Promise<void>> {
  return db.transaction('rw', db.expenses, db.ious, async () => {
    const expenseIds = iou.payments.map((p) => p.expenseId).filter((x): x is string => Boolean(x));
    const expenses = (await db.expenses.bulkGet(expenseIds)).filter((x): x is Expense => Boolean(x));
    await db.expenses.bulkDelete(expenseIds);
    await db.ious.delete(iou.id);
    return async () => {
      await db.transaction('rw', db.expenses, db.ious, async () => {
        await db.expenses.bulkPut(expenses);
        await db.ious.put(iou);
      });
    };
  });
}

interface PaymentInput {
  amount: number;
  date?: string;
  walletId?: string;
  offset?: boolean;
  letGo?: boolean;
}

/**
 * Records money moving on an IOU. For "I owe", the payment becomes an expense
 * (filed under the IOU's category), which is the moment it counts as your spending.
 */
async function addPaymentInTx(trip: Trip, iou: Iou, input: PaymentInput): Promise<IouPayment> {
  const date = input.date ?? todayISO();
  const payment: IouPayment = {
    id: newId(),
    amount: input.amount,
    date,
    at: Date.now(),
    walletId: input.offset || input.letGo ? undefined : input.walletId,
    offset: input.offset || input.letGo || undefined,
    ...(input.letGo ? { letGo: true } : {}),
  };
  if (input.letGo) {
    // Your balance already went down when you paid, so nothing leaves now (paid: 0); it just
    // becomes your own spending. An IOU you only noted has no payment behind it, so it only closes.
    if (iou.direction === 'owesMe' && iou.sourceExpenseId) {
      const name = personName(trip, iou.personId);
      const expense: Expense = {
        id: newId(),
        tripId: trip.id || undefined,
        amount: input.amount,
        paid: 0,
        category: iou.category,
        date,
        note: iou.reason ? `${iou.reason} (let go for ${name})` : `Let go for ${name}`,
        iouId: iou.id,
        letGo: true,
        createdAt: Date.now(),
      };
      await db.expenses.add(expense);
      payment.expenseId = expense.id;
    }
  } else if (iou.direction === 'iOwe') {
    const name = personName(trip, iou.personId);
    const expense: Expense = {
      id: newId(),
      tripId: trip.id || undefined,
      amount: input.amount,
      paid: input.offset ? 0 : input.amount,
      category: iou.category,
      date,
      note: iou.reason ? `${iou.reason} (paid back ${name})` : `Paid back ${name}`,
      walletId: payment.walletId,
      iouId: iou.id,
      createdAt: Date.now(),
    };
    await db.expenses.add(expense);
    payment.expenseId = expense.id;
  }
  iou.payments = [...iou.payments, payment];
  await db.ious.update(iou.id, { payments: iou.payments });
  return payment;
}

export async function addPayment(trip: Trip, iou: Iou, input: PaymentInput): Promise<IouPayment> {
  if (input.amount <= 0) throw new LedgerError('Enter an amount.');
  if (input.amount > remainingOf(iou)) throw new LedgerError(`Only ${formatINR(remainingOf(iou))} is left on this.`);
  return db.transaction('rw', db.expenses, db.ious, () => addPaymentInTx(trip, { ...iou }, input));
}

/** The tick: pays off whatever is left. Returns the payment ids so it can be undone. */
export async function settleRest(trip: Trip, iou: Iou, walletId?: string): Promise<string[]> {
  const left = remainingOf(iou);
  if (left === 0) return [];
  const p = await addPayment(trip, iou, { amount: left, walletId });
  return [p.id];
}

/** Closes what's left on an IOU without anyone paying. */
export async function letGoOf(trip: Trip, iou: Iou): Promise<string[]> {
  const left = remainingOf(iou);
  if (left === 0) return [];
  const p = await addPayment(trip, iou, { amount: left, letGo: true });
  return [p.id];
}

export async function removePayments(iouId: string, paymentIds: string[]): Promise<void> {
  await db.transaction('rw', db.expenses, db.ious, async () => {
    const iou = await db.ious.get(iouId);
    if (!iou) return;
    const drop = iou.payments.filter((p) => paymentIds.includes(p.id));
    await db.expenses.bulkDelete(drop.map((p) => p.expenseId).filter((x): x is string => Boolean(x)));
    await db.ious.update(iouId, { payments: iou.payments.filter((p) => !paymentIds.includes(p.id)) });
  });
}

export interface PersonBalance {
  personId: string;
  /** Still unpaid, you to them. */
  youOwe: number;
  /** Still unpaid, them to you. */
  theyOwe: number;
  /** Positive: they owe you overall. */
  net: number;
}

export function balancesByPerson(trip: Trip, ious: Iou[]): PersonBalance[] {
  return trip.people
    .map((p) => {
      let youOwe = 0;
      let theyOwe = 0;
      for (const i of ious) {
        if (i.personId !== p.id) continue;
        if (i.direction === 'iOwe') youOwe += remainingOf(i);
        else theyOwe += remainingOf(i);
      }
      return { personId: p.id, youOwe, theyOwe, net: theyOwe - youOwe };
    })
    .filter((b) => b.youOwe > 0 || b.theyOwe > 0);
}

/**
 * Settles everything open with one person in a single go.
 * Debts both ways cancel out first (no money moves for that part);
 * only the difference is paid or received through the chosen wallet.
 * With letGo, whatever they still owe after that is let go instead of paid.
 * Returns what was recorded so it can be undone.
 */
export async function settleUpWith(trip: Trip, personId: string, walletId?: string, letGo = false): Promise<{ iouId: string; paymentIds: string[] }[]> {
  return db.transaction('rw', db.expenses, db.ious, async () => {
    const open = (await db.ious.where('personId').equals(personId).toArray()).filter((i) => (i.tripId ?? '') === trip.id && !isSettled(i));
    const mine = open.filter((i) => i.direction === 'iOwe').sort((a, b) => a.createdAt - b.createdAt);
    const theirs = open.filter((i) => i.direction === 'owesMe').sort((a, b) => a.createdAt - b.createdAt);
    const youOwe = mine.reduce((s, i) => s + remainingOf(i), 0);
    const theyOwe = theirs.reduce((s, i) => s + remainingOf(i), 0);
    let offsetLeft = { iOwe: Math.min(youOwe, theyOwe), owesMe: Math.min(youOwe, theyOwe) };

    const record = new Map<string, string[]>();
    const pay = async (iou: Iou, amount: number, offset: boolean) => {
      const p = await addPaymentInTx(trip, iou, { amount, walletId, offset, letGo: letGo && !offset && iou.direction === 'owesMe' });
      record.set(iou.id, [...(record.get(iou.id) ?? []), p.id]);
    };

    for (const list of [mine, theirs]) {
      for (const iou of list) {
        let left = remainingOf(iou);
        const key = iou.direction;
        const off = Math.min(left, offsetLeft[key]);
        if (off > 0) {
          await pay(iou, off, true);
          offsetLeft = { ...offsetLeft, [key]: offsetLeft[key] - off };
          left -= off;
        }
        if (left > 0) await pay(iou, left, false);
      }
    }
    return [...record].map(([iouId, paymentIds]) => ({ iouId, paymentIds }));
  });
}

export async function undoSettlement(entries: { iouId: string; paymentIds: string[] }[]): Promise<void> {
  for (const e of entries) await removePayments(e.iouId, e.paymentIds);
}

/** True when a person appears anywhere in the trip's IOUs or splits, so removing them would break records. */
export async function personInUse(tripId: string, personId: string): Promise<boolean> {
  const iou = await db.ious.where('personId').equals(personId).filter((i) => i.tripId === tripId).first();
  if (iou) return true;
  const exp = await db.expenses
    .where('tripId')
    .equals(tripId)
    .filter((e) => Boolean(e.split && (e.split.payers.some((p) => p.who === personId) || e.split.shares.some((s) => s.who === personId))))
    .first();
  return Boolean(exp);
}
