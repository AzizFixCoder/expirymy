# ExpiryMY

AI Ilmu Competition Project. A kitchen app for Malaysian homes: scan grocery receipts, track what expires first, and cook with what you have.

## Features

- **Receipt scanning on the device** with Tesseract.js (English and Malay). Each scan checks that its items add up to the printed total. There is an optional free second opinion from Google Gemini.
- **AI Chef** ranks 24 Malaysian recipes by what is about to expire.
- **Household learning** remembers corrected receipt names, real shelf lives and the meals you cook.
- **Home** shows kitchen health, a "use first" list and insights (used vs wasted, stock by category, activity).
- **Optional sign-in** with email and password, to sync your kitchen across devices through Supabase. Without an account, everything stays on the device.

## Install and use offline

ExpiryMY is an installable PWA. Open the deployed site in a supported browser and choose **Install app** (or **Add to Home Screen** on iOS). The app shell and its JavaScript/CSS bundles are precached, and same-origin assets are cached as they are loaded. Receipt scanning works offline after its OCR engine and language data have been loaded once online. Your device-stored kitchen data remains available offline; account sync and cloud receipt checks still require an internet connection.

## Run locally

```bash
npm install
npm run dev        # http://localhost:8443
npm test           # unit tests
npm run eval       # accuracy report on receipt photos in tests/ai/receipts/
npm run build
```

## Environment variables

Copy `.env.example` to `.env.local` and fill it in. Never commit `.env.local`.

| Variable | Where it is used | Required |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Sign-in and cloud sync (browser) | No. Without it, the app runs on-device only. |
| `VITE_SUPABASE_ANON_KEY` | Sign-in and cloud sync (browser). Use the anon or publishable key, never a secret key. | No |
| `VITE_AUTH_GOOGLE` | Set to `1` to show "Continue with Google" once Google is enabled in Supabase | No |
| `GEMINI_API_KEY` | Cloud second opinion for receipts (`api/scan-receipt.ts`, server only) | No |
| `GEMINI_MODEL` | Override the Gemini model (default `gemini-flash-lite-latest`) | No |

## Supabase setup (one time)

1. Create a project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor. It creates the `kitchen_data` table with Row Level Security, so each user can only read and write their own row.
2. Go to **Authentication → Sign In / Providers → Email** and turn off **Confirm email**, so new accounts can sign in straight away.
3. Go to **Authentication → URL Configuration**. Set **Site URL** to the deployed address, then add `http://localhost:8443/**` and the deployed address followed by `/**` to **Redirect URLs**.

## Project structure

```
api/             Vercel functions (Gemini receipt reader)
src/ai/          OCR, receipt parser, food dictionary, AI Chef, learning
src/components/  UI building blocks (icons, buttons, sheets, cards)
src/lib/         Data: foods, activity, device storage, Supabase sync
src/pages/       Home, Stock, AI Chef, Add, Profile
supabase/        Database schema
tests/           Unit tests and the receipt accuracy report
```

## Image credits

Food and dish photos come from [TheMealDB](https://www.themealdb.com) and Wikimedia Commons. Authors and licences are listed in [`public/images/CREDITS.md`](public/images/CREDITS.md).
