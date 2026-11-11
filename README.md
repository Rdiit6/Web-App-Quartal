# Quartal: Qurban Digital

This is the front-end of **Quartal**, a live qurban tracking web app for Masjid Al-Mustadam. It's built with Next.js 16 (App Router), React 19 and plain CSS, and has no other dependencies. It implements the Hi-fi design from the Figma file.

## Pages

| Route | What it does |
|---|---|
| `/` | Live dashboard with count-up stats, search and filters (ID, donor name, type, stage, location), animal cards and the About section |
| `/hewan/[id]` | Animal detail: 7-stage timeline, documentation gallery, live vs carcass weight, shohibul list, Maps/Drive links and the "Notify me" button (guest / default / subscribed states) |
| `/register` | Sign-up form with email-format, password-strength and duplicate-email checks |
| `/verify-email` | 6-digit code entry: paste support, 10-minute countdown, resend |
| `/login` | Log in, with "incorrect credentials" and "unverified account" errors |
| `/dashboard` | The donor's followed animals |
| `/panit` | Field committee portal: PIN, choose animal and stage, in-browser camera (photo or video), preview with Retake / Confirm upload, then the upload steps |
| `/acara` | Event scanner: PIN, then continuous QR scanning (`BarcodeDetector`) with a manual-entry fallback. It plays a chime on success and rejects a coupon already used in the current Mon–Sun week (WIB) |

The detail and home pages use `export const revalidate = 60` (ISR), as US-02 requires.

## Demo data and credentials

The backend (Google Sheets and Drive, OTP email, Web Push) isn't wired yet. For now:

- Data comes from `lib/data.js`, read through `lib/repository.js`. Replace those functions with Google Sheets API calls later; the pages won't need to change.
- Accounts, the login session and followed animals live in `localStorage` (`lib/session.js`).
  - **Demo donor account:** `ahmad.fauzi@gmail.com` / `quartal123`.
  - Any 6-digit code verifies a new account.
- **Committee PIN** for `/panit` and `/acara`: `123456` (in `lib/data.js`).
- Coupon redemptions are stored in `localStorage`.
  - `KPN-0311` is pre-seeded as already used this week.
  - Any other ID, such as `KPN-0457`, is valid the first time.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

The camera and scanner need HTTPS or `localhost`.

## Deploy to Vercel

### Option A: GitHub + Vercel dashboard (recommended)

1. Push the code to GitHub:

   ```bash
   git init
   git add .
   git commit -m "Quartal front-end"
   git branch -M main
   git remote add origin https://github.com/<your-username>/quartal.git
   git push -u origin main
   ```

2. Go to https://vercel.com/new, click **Import** next to the `quartal` repo, and leave every setting on its default (Vercel detects Next.js). Click **Deploy**.
3. Every later `git push` redeploys automatically.

### Option B: Vercel CLI

```bash
npm i -g vercel
vercel          # first time: log in, then accept the defaults
vercel --prod
```

## Project structure

```
app/            routes (App Router) + globals.css (design tokens & styles)
components/     UI components; portal/ = /panit and /acara apps
lib/            data.js (mock data), repository.js (data access), session.js, week.js
```
