/** localStorage key for the wallet last used on a trip, so the next spend defaults to it. */
export const lastWalletKey = (tripId: string) => `ee:lastWallet:${tripId}`;

/** Whether the last trip you set up was just for tracking, so the next one starts the same way. */
const JUST_TRACK_KEY = 'ee:justTrack';
export const lastTripJustTracked = (): boolean => localStorage.getItem(JUST_TRACK_KEY) === '1';
export const rememberJustTrack = (on: boolean): void => localStorage.setItem(JUST_TRACK_KEY, on ? '1' : '0');

const LAST_BACKUP_KEY = 'ee:lastBackup';

export function markBackedUp(): void {
  localStorage.setItem(LAST_BACKUP_KEY, String(Date.now()));
}

/** When this device last exported a backup, or null if never. */
export function lastBackupAt(): number | null {
  const v = Number(localStorage.getItem(LAST_BACKUP_KEY));
  return Number.isFinite(v) && v > 0 ? v : null;
}
