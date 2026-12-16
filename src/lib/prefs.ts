/** localStorage key for the wallet last used on a trip, so the next spend defaults to it. */
export const lastWalletKey = (tripId: string) => `ee:lastWallet:${tripId}`;
