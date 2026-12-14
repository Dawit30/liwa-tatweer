# LIWA · Farm-to-camper PWA (hackathon MVP)

> Discover locally. Order directly. Collect conveniently. Stay connected.

Small Al Dhafra farms sell to Liwa International Festival campers, who pre-order and collect at a shared pickup hub. Farmers list products through a chat assistant instead of an app.

Next.js 16 (App Router) + TypeScript + plain CSS. All data is fictional sample data in `lib/data.ts`. Payments, WhatsApp and AI are simulated.

## Run locally

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev          # http://localhost:3000 (no service worker in dev)
```

To try the installable, offline-capable version:

```bash
npm run build
npm start            # http://localhost:3000
```

Open it on your phone on the same Wi-Fi via the "Network" address that `npm start` prints. (Phones only install PWAs from HTTPS or localhost, so use a Vercel deploy to test installing.)

Other scripts: `npm run typecheck`, `npm run icons` (regenerates `public/icons/*.png` from the SVG in `scripts/generate-icons.mjs`).

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel choose **Add New → Project**, import the repository and keep the defaults (framework: Next.js, build: `npm run build`). No environment variables are needed.
3. Click **Deploy**. Every push to the main branch redeploys.

Or from a terminal: `npm i -g vercel`, then `vercel` (preview) and `vercel --prod`.

## Install on a phone

Open the deployed HTTPS address once and let it finish loading (this saves the app for offline use).

- **iPhone (Safari):** Share button → **Add to Home Screen** → Add.
- **Android (Chrome):** menu ⋮ → **Install app** (or **Add to Home screen**), or tap the install banner.

LIWA then opens full screen from its icon. Pages you have opened, and all farm and product pages, work without a connection; your order, follows and cart are kept on the phone.

## What's inside

| Route | Screen |
| --- | --- |
| `/` | Home: language toggle, hero, festival dates, how it works, featured farms, popular products |
| `/farms` | Explore with search and filters (All, Dates, Honey, Vegetables, Available now); `?filter=now&q=honey` |
| `/farms/[id]` | Farm profile: follow, share, farmer story, products |
| `/products/[id]` | Product: bulk tiers, quantity stepper, Camp Box toggle, add to order |
| `/checkout` | Order grouped by farm, edit/remove, name + UAE mobile validation, pickup slot, payment |
| `/orders` | Order history and followed farms |
| `/orders/[id]` | QR pickup code, status tracker, "Simulate next status" |
| `/assistant` | Farmer chat: voice note, photos, read-back, quick replies, publish, order notification, text input, simulated mic |

```
app/            routes, manifest.ts, globals.css, precache-manifest (list of pages for the service worker)
components/     Art.tsx (SVG illustrations and icons), AppShell (frame, bottom nav, toast, SW registration), ui.tsx, views/
lib/data.ts     sample farms, products, bulk tiers, bundle, hub, time slots
lib/store.tsx   React context persisted to localStorage: language, cart, follows, orders
lib/i18n.ts     English and Arabic copy
public/sw.js    service worker (app shell + page caching, offline fallback)
```

## Business rules kept in the code

- No "organic", "certified" or "ADAFSA verified" badges anywhere.
- Every visitor screen shows a **Sample data** tag; all farms, people, prices and quantities are fictional.
- Online payment is labelled **Test mode**; nothing is charged.
- The assistant never publishes a listing until the farmer taps or types "Yes, publish".
- Khalas dates bulk pricing: 1–4 kg AED 40/kg, 5 kg+ AED 36/kg, 10 kg+ AED 34/kg.

## Notes

- Orders are stored in the browser (`localStorage`), so they exist only on the device that placed them.
- The service worker registers only in production builds. After changing `public/sw.js`, bump `VERSION` at the top so phones drop the old cache.
