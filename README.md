# Don't Scroll

One good thing to do instead of scrolling. You tell it how much time, money and energy you have and where you are. It picks one activity from a built-in library of about 1,950 activities, based on the specific things you want to get better at.

## Features

- **Onboarding:** pick specific interests (Running, Guitar, Baking, Chess, Video games… 144 across 16 categories, about 1,950 activities, each interest with calm and active options), mark the ones that are **goals** (suggested more often), and check off gear you own (40 items: weights, yoga mat, ukulele, deck of cards, camera, grill, dog…).
- **Check-in:** time (5 / 15 / 30 / 60+ min), budget ($0 / $10 / $20 / $50+), energy, where you are, and which of your gear you have with you right now. Time of day and weather (via Open-Meteo, optional) are detected automatically.
- **One decision:** picks a category first, then one of your interests in it, then the best activity, so no single area (like workouts) takes over. Time and budget steer it: an hour gets things that fill an hour, and setting a budget gets paid things (classes, rentals, events) unless nothing paid fits. Favors neglected interests and goals, avoids anything shown in the last day and recent skips, and filters out anything that doesn't fit (gear, weather, daylight, late-night calls…).
- **Skip with a reason:** "too tired" lowers energy, "not enough time" shortens time, "too expensive" lowers budget, "not feeling it" steers away from that interest, and "never" hides the activity (undo in Settings).
- **Did it:** optional minutes and a note, saved to your history.
- **Log:** total done, time logged, last 7 days, per-interest bars, a goal that needs attention, and recent history (short lists with "Show all").
- **Your data stays on your device.** No account or database. Export a backup file from Settings and import it on another phone.
- Works as a full web page on a computer and as an app on your phone's home screen (PWA).

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Put it online (free)

1. Import this GitHub repo on [vercel.com](https://vercel.com) and click **Deploy**. No settings or environment variables needed.
2. On your phone, open the site and install it: **Share → Add to Home Screen** on iOS (Safari), or **Install app** on Android (Chrome).

## Where data is stored

Everything is saved in the browser on each device (localStorage). There are no accounts and nothing is sent to a server. The only network call is an optional weather lookup sent to Open-Meteo.

- Each person and each device has its own separate data.
- On iPhone, the home-screen app and Safari keep **separate** data. Pick one and stick with it (the home-screen app is best).
- Clearing your browser data or deleting the app erases it. Use **Settings → Export** now and then to save a backup file, and **Import** to restore it or move to a new phone.

## Project layout

| Path | What it is |
|---|---|
| `src/lib/activities/` | The activity library: one file per category, grouped by interest (add or edit activities here) |
| `src/lib/catalog.ts` | Categories, interests, gear, check-in options, skip reasons |
| `src/lib/picker.ts` | Filtering, scoring, and skip handling |
| `src/lib/store/local.ts` | On-device storage, backup export/import |
| `src/components/` | Screens: setup, now (check-in + pick), log, settings |

## Scripts

- `npm run dev`: start the dev server
- `npm test`: run the tests
- `npm run lint`: run lint
- `npm run build`: build for production
