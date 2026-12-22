import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Profile } from '../db';

/** undefined while loading, null before setup. */
export function useProfile(): Profile | null | undefined {
  return useLiveQuery(async () => (await db.profile.get('me')) ?? null, []);
}
