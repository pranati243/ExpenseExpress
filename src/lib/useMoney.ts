import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../db';
import { currentBalance } from './balance';
import { jarBalances, totalInJars } from './jars';
import { useProfile } from './useProfile';

/** Your balance, what's set aside in jars, and what's free to spend. */
export function useMoney() {
  const profile = useProfile();
  const expenses = useLiveQuery(() => db.expenses.toArray(), []);
  const incomes = useLiveQuery(() => db.incomes.toArray(), []);
  const ious = useLiveQuery(() => db.ious.toArray(), []);
  const jars = useLiveQuery(() => db.jars.orderBy('createdAt').toArray(), []);
  const moves = useLiveQuery(() => db.jarMoves.toArray(), []);

  return useMemo(() => {
    if (!profile || !expenses || !incomes || !ious || !jars || !moves) return { profile, ready: false as const };
    const balance = currentBalance(profile, expenses, incomes, ious);
    const balances = jarBalances(moves);
    const inJars = totalInJars(jars, balances);
    return { profile, ready: true as const, expenses, incomes, ious, jars, moves, balance, balances, inJars, free: balance - inJars };
  }, [profile, expenses, incomes, ious, jars, moves]);
}
