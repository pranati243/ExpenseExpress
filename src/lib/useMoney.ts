import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../db';
import { cashInHand, currentBalance } from './balance';
import { jarMoney, totalInJars, tripUseByJar } from './jars';
import { useProfile } from './useProfile';
import { useToday } from './useToday';

/** Your balance, what's set aside in jars, and what's free to spend. */
export function useMoney() {
  const profile = useProfile();
  const today = useToday();
  const expenses = useLiveQuery(() => db.expenses.toArray(), []);
  const incomes = useLiveQuery(() => db.incomes.toArray(), []);
  const ious = useLiveQuery(() => db.ious.toArray(), []);
  const jars = useLiveQuery(() => db.jars.orderBy('createdAt').toArray(), []);
  const moves = useLiveQuery(() => db.jarMoves.toArray(), []);
  const trips = useLiveQuery(() => db.trips.toArray(), []);

  return useMemo(() => {
    if (!profile || !expenses || !incomes || !ious || !jars || !moves || !trips) return { profile, ready: false as const };
    const balance = currentBalance(profile, expenses, incomes, ious, today);
    const cash = cashInHand(profile, expenses, incomes, ious, trips, today);
    const tripUse = tripUseByJar(trips, expenses);
    // What's actually left in each jar once trips it pays for have spent from it.
    const balances = jarMoney(moves, trips, expenses, today);
    const inJars = totalInJars(jars, balances);
    return { profile, ready: true as const, expenses, incomes, ious, jars, moves, trips, tripUse, balance, cash, bank: balance - (cash ?? 0), balances, inJars, free: balance - inJars };
  }, [profile, expenses, incomes, ious, jars, moves, trips, today]);
}
