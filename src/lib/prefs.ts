/** localStorage key for the wallet last used on a trip, so the next spend defaults to it. */
export const lastWalletKey = (tripId: string) => `ee:lastWallet:${tripId}`;

const LAST_BACKUP_KEY = 'ee:lastBackup';

export function markBackedUp(): void {
  localStorage.setItem(LAST_BACKUP_KEY, String(Date.now()));
}

/** When this device last exported a backup, or null if never. */
export function lastBackupAt(): number | null {
  const v = Number(localStorage.getItem(LAST_BACKUP_KEY));
  return Number.isFinite(v) && v > 0 ? v : null;
}
