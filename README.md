# Quartal: Qurban Digital + Halal Monitor

This is the front-end of **Quartal**, a live qurban tracking web app for Masjid Al-Mustadam. Outside the qurban season it becomes a **halal slaughterhouse monitoring system**. It's built with Next.js 16 (App Router), React 19 and plain CSS, and has no other dependencies. It implements the Hi-fi design from the Figma file.

The home page switches modes by the Hijri date. During 1–13 Dhul Hijjah it runs qurban tracking; the rest of the year it points to the Halal Monitor. Add `?season=qurban`, `?season=prep` or `?season=halal` to the home URL to preview a mode. The full feature and UI/UX write-up is in [`docs/halal-monitor.md`](docs/halal-monitor.md).

## Pages: Halal Monitor (year-round)

| Route | What it does |
|---|---|
| `/halal` | Hub: batch verification box, network compliance score, slaughterhouse explorer (sorted with sites that need attention first), latest verdicts, and the 10 halal control points |
| `/halal/rph/[id]` | Slaughterhouse profile: compliance ring, 14-day trend, pass rate per control point, batch history, findings with corrective actions, BPJPH certificate and Juleha slaughterer roster |
| `/halal/batch/[code]` | Public verification page (the QR target on carcass tags): verdict banner, checklist results, slaughterer, evidence and a printable certificate |
| `/halal/inspeksi` | Inspector phone portal: PIN, batch setup, one control point per screen (Pass / Fail / N/A with notes and a photo), review, submit |

Every qurban animal page (`/hewan/[id]`) now also has a **Halal slaughter check** card that uses the same checklist.

## Pages: Qurban tracking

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
- **Committee PIN** for `/panit`, `/acara` and `/halal/inspeksi`: `123456` (in `lib/data.js`).
- Halal Monitor data comes from `lib/halal-data.js` through `lib/halal-repository.js`. Every slaughterhouse, person and certificate number there is **fictional**. Batches for the last 30 days are generated deterministically for each site and date, and each site has its own story: one is suspended after a critical stunning failure, one has an open segregation finding, one has a certificate expiring soon, and one is still pending certification.
- Inspections submitted from `/halal/inspeksi` are saved in `localStorage`, and their public `/halal/batch/<code>` page works on the same browser.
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
app/halal/      Halal Monitor routes (hub, rph/[id], batch/[code], inspeksi)
components/     UI components; portal/ = /panit, /acara and /halal/inspeksi apps
components/halal/  compliance ring, trend bars, verdict chips, batch view, explorer
lib/            data.js (mock data), repository.js (data access), session.js, week.js
lib/halal-*.js  halal checklist, verdict/score rules, mock sites + data access
lib/hijri.js    Hijri date and season detection (qurban / prep / halal)
docs/           halal-monitor.md: features, UI/UX decisions, data model
```
