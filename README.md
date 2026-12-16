# ExpenseExpress

Trip expense tracker for INR: plan a trip with a budget and wallets (Cash, Card, UPI…), log every spend before, during and after the trip, and see what's left.

Data lives only on the device that uses it (IndexedDB in the browser). There is no server and no account.

## Run on your laptop

```
npm install
npm run dev
```

Open http://localhost:5173. To try it on a phone on the same Wi-Fi, open the "Network" address Vite prints.

## Put it on your iPhone

The app is published free on GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.
Open the Pages link in Safari → Share → **Add to Home Screen**. It then opens full-screen and works offline.

## Build phases

1. **Done:** trips, wallets and starting money, budget, expenses by category/date/phase, daily logbook.
2. IOUs (I owe / owes me), splits with uneven shares and multiple payers, tick-to-settle.
3. End-of-trip wrap-up with charts: saved vs budget, category and daily breakdowns.
4. Polish: more animations, backup export/import.

## Code map

- `src/db.ts`: data model and IndexedDB schema (Dexie)
- `src/lib/`: money (paise integers), dates, categories, trip maths
- `src/screens/`: Home (boarding passes), TripForm, TripDashboard
- `src/components/`: expense sheet, icons (hand-drawn SVG, no emoji), animations
