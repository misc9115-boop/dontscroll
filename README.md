# Don't Scroll

One good thing to do instead of scrolling. You tell it how much time, money and energy you have and where you are. It picks one activity from a built-in library of 160 activities, based on what you want to get better at.

## Features

- **Onboarding:** pick categories, mark each as a **goal** (suggested more often) or a **hobby**, and check off gear you own.
- **Check-in:** time (5 / 15 / 30 / 60+ min), budget ($0 / $10 / $20 / $50+), energy, and where you are. Time of day and weather (via Open-Meteo, optional) are detected automatically.
- **One decision:** smart rotation favors neglected categories and goals, balances the week, avoids repeats and recent skips, and adds a little randomness. It filters out anything that doesn't fit (gear, weather, daylight, late-night calls…).
- **Skip with a reason:** "too tired" lowers energy, "not enough time" shortens time, "too expensive" lowers budget, "not feeling it" steers away from that category, and "never" hides the activity (undo in Settings).
- **Did it:** optional minutes and a note, saved to your history.
- **Stats:** total done, time logged, last 7 days, per-category bars, a goal that needs attention, and recent history.
- Installable on your phone's home screen (PWA), dark theme.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase keys it runs in **local mode**: no login, and data is saved in your browser only.

## Turn on accounts & sync (Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql). It creates the tables with row-level security so each user only sees their own data.
3. Copy `.env.example` to `.env.local` and fill in the values from **Project Settings → API** (project URL and publishable/anon key).
4. Optional: to skip the confirmation email while testing, turn off **Authentication → Sign In / Providers → Email → Confirm email**.
5. Restart `npm run dev`. You'll now see a sign-in screen.

## Deploy (Vercel)

Import the GitHub repo on [vercel.com](https://vercel.com) and add the two `NEXT_PUBLIC_SUPABASE_*` env vars. In Supabase, set **Authentication → URL Configuration → Site URL** to your Vercel URL. On your phone, open the site and use **Share → Add to Home Screen** (iOS) or **Install app** (Android).

## Project layout

| Path | What it is |
|---|---|
| `src/lib/activities.ts` | The activity library (add or edit activities here) |
| `src/lib/catalog.ts` | Categories, gear, check-in options, skip reasons |
| `src/lib/picker.ts` | Filtering, scoring, and skip handling |
| `src/lib/store/` | Data layer: `local.ts` (browser) and `cloud.ts` (Supabase) |
| `src/components/` | Screens: onboarding, check-in/suggestion, stats, settings |
| `supabase/schema.sql` | Database tables and security policies |

## Scripts

- `npm run dev`: start the dev server
- `npm test`: run the picker tests
- `npm run lint`: run lint
- `npm run build`: build for production
