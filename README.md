# ExpenseExpress

Everyday expense tracker with trips built in.

Trip expense tracker for INR: plan a trip with a budget and wallets (Cash, Card, UPI…), log every spend before, during and after the trip, and see what's left.

Data lives only on the device that uses it (IndexedDB in the browser). There is no server and no account.

## Run on your laptop

```
npm install
npm run dev
```

Open http://localhost:5173. To try it on a phone on the same Wi-Fi, open the "Network" address Vite prints.

## Money rules

- An expense's amount is what counts as *your* spending. For a shared bill that's your share, minus anything you still owe on it.
- "I owe" IOUs become spending when you tick them (or record a part payment).
- Wallets track real cash flow: a bill you paid in full leaves the wallet in full; money paid back to you goes into the wallet you pick.

Run `npm test` for the split and wrap-up maths tests.

## Put it on your iPhone (free, no Mac)

The app is published free on GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

1. On the iPhone, open **Safari** and go to https://pranati243.github.io/ExpenseExpress/
2. Tap **Share**, then **Add to Home Screen**. If there's an **Open as Web App** switch, leave it on. Tap **Add**.
3. Open it from the new icon and set it up there. It runs full-screen and works offline.

Good to know:

- The Home Screen app keeps its own data, separate from the Safari tab. Set up in the installed app, or move data in with a backup file.
- Deleting the icon deletes its data. Export a backup now and then (Settings, Backup).
- The picture iOS shows while starting the app (`public/launch`, made by `scripts/launch-images.mjs`) is picked up when the app is added to the Home Screen, so an older install needs adding again to get it.
- New versions arrive on their own. The icon picture is the exception: iOS keeps the old one until you remove and re-add the app, so export a backup first.

### Why not React Native?

It would mean rewriting every screen and the storage layer, and the free ways to run it on an iPhone are worse: Expo Go is a development tool that opens the project inside Expo's own app, and apps signed with a free Apple ID stop opening after 7 days until they're signed again. A normal install needs Apple's paid developer programme.

## Categories and types

Every category can be renamed, recoloured or given a new icon, built-in ones included (Reset puts a built-in back). Any category except Misc can be removed: its spends, IOUs and autopays move to a category you pick, and removed built-ins can be brought back.


Each category can have optional **types** (e.g. Fuel, Train, Car rental inside Transport). Transport starts with nine you can rename or delete; add your own from the "Add type" chip when logging, or from **Categories** at the bottom of the trips screen. The Wrap-up breaks each category down by type.

## Moving data between laptop and phone

At the bottom of the trips screen there's a small **Backup & move data** link (next to **Categories**), with a note of when you last backed up.
Export a backup file on one device, send it to the other (email, WhatsApp, Drive or iCloud), and import it there.
"Add to this device" brings the file's trips over and keeps trips that only exist on the phone; "Replace everything" makes the device match the file.

## Everyday tracker

- First open asks your name, what's in your account now, and any money that comes in monthly (and on which day).
- Bank and cash: UPI and card come out of the bank. Tap "Add the cash you have" on Home to track cash too; then spends marked Cash come out of it, and you can take out, deposit or count it.
- Secret purse (the small purse on Home): emergency money that isn't in any total. The amount is hidden until you tap it. It isn't locked, and it's included in backup files.
- Splits: equally, exact amounts (type sums like 20+50), shares, or **Dishtribute**: price each dish, tap who had it, and share tax, tip or a discount by what each person ordered, or equally.
- Home shows your balance and this month (payday to payday).
- Log spends or money in with the coin button; monthly income is added on its day automatically, catching up if the app wasn't opened.
- Autopays (Home → Coming up → Autopays): name, amount, day, category; paid on their day, with skip-one, pause, and an optional end date. Home lists what's due in the next two weeks; the Calendar marks scheduled days.
- Monthly plan (Settings or Home): a spending limit for everyday spending. Home shows what's safe to spend after autopays still due, and per day. The monthly wrap-up (Home → Month wrap-up, or Calendar) shows in vs out, saved, limit result, categories with types, day by day, income, trips, top spends, and can be shared as an image.
- Goals tab: wishlist items (fill them up, then Buy it) and piggy banks (optional goal and date, with a per-month pace). Money in jars stays in your account but is set aside; Home shows Free to spend. Jar purchases stay out of monthly spending. Each closed month's wrap-up suggests how to split what you saved into jars.
- A trip can be paid from a piggy bank: its spends use up that jar before your free money. Home shows the trip you're on (or the next one within a month) and nudges for a backup after two weeks.
- Friends tab: IOUs with friends outside trips (tick to settle, part payments, settle up), and everyday bills can be split with friends from the Spend sheet. It reuses the trip ledger: what you owe counts as spending when you tick it; money paid back goes into your balance.
- A trip can be **Just track** (no budget or starting money, stats at the end) or **Plan a budget**. The new-trip form remembers which you used last.
- Calendar shows each day (trip days underlined in gold); Trips live in their own tab and stay out of the monthly figures.
- Dark mode follows the phone; Settings → Appearance can fix it to light or dark. Colours are variables at the top of `src/styles.css`.
- Settings: name, balance correction, monthly income, when your month starts, categories, backup.

## Build phases

1. **Done:** trips, wallets and starting money, budget, expenses by category/date/phase, daily logbook.
2. **Done:** travel buddies, IOUs (I owe / owes me), splits (equal, exact, shares; one or several payers), tick-to-settle, part payments, settle-up with netting, undo.
3. **Done:** wrap-up tab: saved vs budget (before and after settling), where it went by category, pre/during/post split, day-by-day chart, wallets, top spends, buddies, trip-complete stamp, save or share as an image.
4. **Done:** your own categories (name, icon, colour; manage from the trips screen), backup and move data between devices, undo after deleting a spend, coin shower when a trip ends under budget, screen fades, last-backup reminder.

## Code map

- `src/db.ts`: data model and IndexedDB schema (Dexie)
- `src/lib/`: money (paise integers), dates, categories, trip maths, split maths (`split.ts`, tested) and IOU writes (`ledger.ts`)
- `src/screens/`: Home (boarding passes), TripForm, TripDashboard (logbook), Ledger (IOUs), Wrapup
- `src/components/charts.tsx`: hand-built SVG charts; colors in `src/lib/chartColors.ts` were checked for colour-blind safety
- `src/components/objects.tsx`: the small solid drawings for spends, money in, wallets, travel and the tab bar; tinted by category colour
- `src/components/Sticker.tsx`, `PageHead.tsx`: the die-cut objects and big titles on the main tabs. Colours and type are variables at the top of `src/styles.css`
- `src/components/`: expense sheet, icons (hand-drawn SVG, no emoji), animations
