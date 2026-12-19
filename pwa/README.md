# Hayyak · Farm-to-camper PWA (hackathon MVP)

> Discover locally. Order directly. Collect conveniently. Stay connected.

Small Al Dhafra farms sell to Liwa International Festival campers, who pre-order and collect at a shared pickup hub. Farmers list products through a chat assistant instead of an app.

Next.js 16 (App Router) + TypeScript + plain CSS. All data is fictional sample data in `lib/data.ts`. Payments and the in-app farmer chat preview are simulated; the real farmer assistant is a Telegram bot.

## Run locally

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # Supabase URL + publishable key, Telegram bot username
npm run dev          # http://localhost:3000 (no service worker in dev)
```

To try the installable, offline-capable version:

```bash
npm run build
npm start            # http://localhost:3000
```

Open it on your phone on the same Wi-Fi via the "Network" address that `npm start` prints. (Phones only install PWAs from HTTPS or localhost, so use a Vercel deploy to test installing.)

Other scripts: `npm run typecheck`, `npm run icons` (regenerates `public/icons/*.png` from the SVG in `scripts/generate-icons.mjs`).

## Telegram farmer bot

Farmers list products through the bot; the webhook is `app/api/telegram/route.ts`, the flow is in `lib/telegram/`.

Flow: `/start` → choose English or العربية → short intro → farm name (first time only) → send a product photo (caption can add price or quantity) → Gemini reads the photo and writes a draft (name EN/AR, description, category, unit, suggested price) → **Yes** publishes it, **No** discards it, **Edit** changes any field. Nothing is published without Yes, price and quantity must be set first, and organic or certification wording is stripped. `/language`, `/cancel` and `/help` work at any time. A farmer record created in advance can be linked with `t.me/<bot>?start=<link_token>`.

Setup:

1. Create the bot with @BotFather and put its username in `TELEGRAM_BOT_USERNAME`.
2. Set `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `SUPABASE_SECRET_KEY` and `GEMINI_API_KEY` (from [Google AI Studio](https://aistudio.google.com/apikey)) in Vercel (see `.env.example`), then redeploy.
3. Apply `supabase/migrations/20261214000004_telegram_bot.sql` (bot state table + public `product-images` bucket).
4. Point Telegram at the deployment once:

```bash
curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
  -d url="https://<your-app>.vercel.app/api/telegram" \
  -d secret_token="$TELEGRAM_WEBHOOK_SECRET" \
  -d allowed_updates='["message","callback_query"]'
```

Check it with `curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/getWebhookInfo"`.

### Voice notes

Farmers can also send a voice note (up to 2 minutes). ElevenLabs Scribe turns it into text (`lib/telegram/stt.ts`), the bot shows what it heard, and Gemini decides what the farmer wants:

- **New listing** ("I have 20 kg of Khalas dates at 40 dirhams a kilo"): the same draft and Yes / No / Edit read-back as a photo. A photo can be sent before tapping Yes; without one the product is published with no image.
- **Stock update** ("I have another 10 kg", "the honey is sold out", "dates are available again"): matched to one of the farm's products and read back ("Add 10 kg of Khalas dates (new total 30 kg). Is this correct?"). Nothing changes until Yes. If a number or product isn't clear, the bot asks instead of guessing.

Needs `ELEVENLABS_API_KEY` in Vercel.

### Order alerts

After checkout the app calls `POST /api/orders/notify`, which sends each farm's order to its farmer on Telegram once: items to prepare, amount, paid online or pay at the hub, and a drop-off time (one hour before the pickup slot). The farmer taps **Confirm** or **Can't fulfil**; the order status changes, the visitor's order page shows it and a visitor notification is stored. `/orders` in the bot lists everything to bring to the hub for open orders today and tomorrow. Needs `supabase/migrations/20261214000006_order_alerts.sql`.

The sample farms in `seed.sql` have no Telegram chat. To receive their orders in a demo, give the farmer a link token and open the deep link from the farmer's phone:

```sql
update public.farmers set link_token = 'demo-nakhla' where id = (select farmer_id from public.farms where slug = 'nakhla-farm');
-- then open t.me/<bot>?start=demo-nakhla
```

## Abdullah, the AI guide (Gemini)

A floating Abdullah button sits on every visitor screen (not on the welcome, sign-in, farmer or hub screens; on the festival map he is already the walking guide). Each page shows a short hint once per session ("Need help checking out?") and starter questions. Visitors type or speak (browser speech recognition, where the phone supports it).

- `app/api/guide/route.ts` → `lib/guideAI.ts`: signed-in visitors only, 10 questions/min each. Gemini (`GEMINI_API_KEY`, optional `GEMINI_MODEL`, same as the Telegram bot) answers only from Hayyak's data: the live catalogue, Camp Box, hub, pickup times, Hayyak Talent, festival map places, and the visitor's own orders and cart sent by their device.
- Replies carry up to 3 "take me there" buttons; every link is checked against the app's real pages before it is shown.
- Replies are spoken in Abdullah's ElevenLabs voice through `/api/tts` (captions always shown, mute is remembered). Without a key or a network, he answers with shortcut buttons instead.

## Map guide voice (ElevenLabs)

Abdullah, the guide on `/map`, speaks with an ElevenLabs voice ("Khalifa Emirati", Gulf accent, English and Arabic):

- **Fixed lines** (hello, intro, turn left/right now, turn in 30/40/50/60 m, off route, arrived) are pre-recorded mp3s in `public/audio/{en,ar}/`, listed in `lib/guideAudio.ts` and precached by the service worker, so they play offline.
- **Custom lines** (the intro with the place name and distance, "You have arrived at …") go through `POST /api/tts`, which calls ElevenLabs on the server with `ELEVENLABS_API_KEY` (never sent to the browser). Signed-in visitors only, 8 requests a minute per visitor and 40 overall per server instance, results cached in memory. Optional env: `ELEVENLABS_VOICE_ID`, `ELEVENLABS_TTS_MODEL` (default `eleven_multilingual_v2`). Clips and live lines are 128 kbps / 44.1 kHz mp3.
- Any line without audio, or any playback or API error, falls back to a male phone voice (speechSynthesis, matched by voice name), otherwise captions only. A failed `/api/tts` call returns an `X-TTS-Error` header with the ElevenLabs reason.
- The mouth follows the audio's loudness while an ElevenLabs line plays.

## Pickup hub dashboard

`/hub` is for hub staff (tablet layout): today's and tomorrow's orders by farm, quantities to receive, "Mark ready", a pickup desk that scans the visitor's QR code (or takes the typed order ID), takes payment by card, NFC tap or cash and marks the order collected, and a daily summary of what each farm is owed (manual payout). Staff are added by hand:

```sql
insert into public.hub_staff (user_id) select id from auth.users where email = 'staff@example.com';
```

## Supabase (auth + data)

Visitors sign in with Supabase Auth (email + password; Google when `NEXT_PUBLIC_AUTH_GOOGLE=true`). Farmers never sign in here: the welcome-screen farmer card and the home-page farmer link open the Telegram bot directly (`TELEGRAM_BOT_USERNAME`, built into `NEXT_PUBLIC_TELEGRAM_BOT_URL`; falls back to `liwaprojbot`).

- `proxy.ts` refreshes the session and guards routes: signed-out visitors go to `/welcome` (or `/farmer` if they last chose Farmer), deep links go to `/auth?next=…`. The remembered role is a routing hint only.
- `supabase/migrations/` holds the schema, RLS and the `place_order` RPC; `supabase/seed.sql` mirrors `lib/data.ts` (regenerate with `node scripts/generate-seed.mjs`).
- `lib/db.ts` is the visitor data layer (profile, followed farms, checkout, cancel). Checkout writes one pending order per farm; prices and totals are set by the database, never the client.
- The catalogue screens still read `lib/data.ts`; the DB rows match them by `slug`.

One-time setup in the Supabase dashboard (Authentication → URL Configuration): set **Site URL** to the deployed URL and add `http://localhost:3000/**` and `https://<your-app>.vercel.app/**` to **Redirect URLs**, or confirmation and reset links will point to the wrong place.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel choose **Add New → Project**, import the repository and set **Root Directory** to `pwa`, and add the variables from `.env.example` under **Environment Variables** (they are read at build time, so redeploy after changing them).
3. Click **Deploy**. Every push to the main branch redeploys.

Or from a terminal: `npm i -g vercel`, then `vercel` (preview) and `vercel --prod`.

## Install on a phone

Open the deployed HTTPS address once and let it finish loading (this saves the app for offline use).

- **iPhone (Safari):** Share button → **Add to Home Screen** → Add.
- **Android (Chrome):** menu ⋮ → **Install app** (or **Add to Home screen**), or tap the install banner.

Hayyak then opens full screen from its icon. Pages you have opened, and all farm and product pages, work without a connection; your order, follows and cart are kept on the phone.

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
