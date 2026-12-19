# LIWA: Notes for Judges

See the [README](README.md) for setup and an overview.

![System architecture](docs/architecture.png)

## Novelty

### What already exists and how LIWA differs

Farmers can already advertise produce in messaging groups, and online marketplaces let shoppers order from multiple sellers. When visitors arrange purchases in separate chats, they have to track each farm’s reply and agree on where to collect each order.

**LIWA brings those orders together at one festival pickup desk.** A farmer can turn an Arabic voice note into a bilingual listing, review it and approve it in Telegram. Each farm accepts or declines its part of the order independently. The visitor uses one QR code to collect all confirmed items, even if another farm declines.

### 1. A voice note becomes a listing the farmer controls

A farmer can say “عندي عشرين كيلو تمر خلاص، الكيلو بأربعين درهم” — 20 kg of Khalas dates at AED 40 per kg. LIWA distinguishes a new listing from a stock change, asks for missing quantities and presents a bilingual draft. The farmer can correct the price before approving publication.

**Where to see it** — [Start as a Farmer](https://t.me/liwaprojbot). In a configured test chat, send the example as audio, edit the price and inspect the revised draft. Reject it to end the demo without publishing. [Voice interpretation](https://github.com/Dawit30/liwa-tatweer/blob/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa/lib/telegram/bot.ts#L476) · [Approval and missing fields](https://github.com/Dawit30/liwa-tatweer/blob/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa/lib/telegram/bot.ts#L333-L389)

### 2. Two farms, one pickup

Each producer can answer independently. The visitor keeps one reference even if one farm declines. At collection, the database locks the matching rows, skips cancelled orders and refuses a second handover. Staff can still reconcile amounts by farm.

**Where to see it** — With two linked test farms, order one item from each. Compare the two Telegram alerts with the single QR in [Orders](https://liwa-tatweer-bmi1.vercel.app/orders). Have one farm decline. Authorized staff can scan the code at [the hub](https://liwa-tatweer-bmi1.vercel.app/hub) and repeat the scan to demonstrate the safeguard. [Order split and collection](https://github.com/Dawit30/liwa-tatweer/blob/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa/supabase/migrations/20261214000005_hub.sql#L63-L116) · [Farmer replies](https://github.com/Dawit30/liwa-tatweer/blob/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa/lib/telegram/orders.ts)

### 3. Directions that work with the festival’s own map

LIWA computes walking routes on the device using a graph of festival roads. Abdullah can suggest destinations from a list of valid app links. The map can use saved voice clips for turns when connectivity drops.

**Where to see it** — Sign in, open [Map](https://liwa-tatweer-bmi1.vercel.app/map), select a destination and choose **Simulate walk**. Watch the remaining distance and ETA change. [Route calculation](https://github.com/Dawit30/liwa-tatweer/blob/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa/lib/festivalMap.ts#L291-L351) · [Guide link filtering](https://github.com/Dawit30/liwa-tatweer/blob/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa/lib/guideAI.ts#L118) · [Walk simulation](https://github.com/Dawit30/liwa-tatweer/blob/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa/components/views/MapView.tsx#L341-L393)

## AI tools used

| Tool | How LIWA uses it |
|---|---|
| Google Gemini | Interprets farmers’ messages and photos to help draft bilingual product listings. It also generates answers for Abdullah, the festival guide. |
| ElevenLabs | Converts text into spoken replies so visitors can listen to Abdullah’s answers. Also transcribes farmers’ voice notes (speech-to-text), produced Abdullah’s prerecorded voice clips, and generated the AI portrait images of the sample Talent providers. |
| Claude | Assisted with developing the LIWA Talent feature for local photographers and translators. |
| Claude Code (Claude Opus / Sonnet via Claude Projects) | Built most of the app: the Next.js PWA, the Supabase schema, the Telegram farmer bot, the festival map and the Talent feature. Claude also wrote the project context documents and drafts. |
| AI image tool (supplied by the team) | Created the Abdullah character artwork. |

Farmers review and approve listings before publication. Live Gemini and ElevenLabs requests require an internet connection and configured credentials. Prerecorded greetings can play without a live AI request.

## What is real

**Live check · 19 December 2026.** The [public app](https://liwa-tatweer-bmi1.vercel.app/welcome) displayed the visitor entry and a link to @liwaprojbot. Switching to Arabic changed the welcome text and showed Abdullah’s Arabic greeting. The deployed revision and signed-in transactions were not independently verified.

| Feature | What works or is implemented | What is simulated or still unverified |
|---|---|---|
| Catalogue | The app reads Supabase and can display farmer-approved listings. | Seed farms and stories are fictional. A failed read can display [sample data](https://github.com/Dawit30/liwa-tatweer/blob/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa/lib/catalogue.ts#L144). A visible product alone does not prove a live database connection. |
| Farmer assistant | Telegram, Gemini and ElevenLabs integrations handle photos, audio, drafts and alerts. | Credentials and a linked chat are required. A full production exchange was not tested. |
| Checkout and pickup | PostgreSQL creates farm orders. The app generates QR references. Staff can record collection. | No live order or physical handover was verified. Bulk prices and Camp Box amounts may differ from the desk total because SQL uses base prices and stores the bundle in notes. |
| Payments | The desk records a payment method and produces totals for manual payouts. | **Online payment is Test mode. No money is charged.** Recording card or cash payment does not process it. |
| Map | Device GPS and heading can drive the route. The routing code ran locally. | **Simulate walk** supplies synthetic positions. Geographic alignment and the hub pin are estimates. On-site accuracy remains unverified. |
| Abdullah | The welcome greeting is visible. Recorded audio, generated answers and live speech use separate paths. | A prerecorded clip does not verify a Gemini answer or a live ElevenLabs call. Both cloud paths require configuration. |
| LIWA Talent | Visitors can save bookings locally. The code also supports server storage and private provider replies. | Providers are fictional. A local demo response is simulated. Production migration status is unknown. [The API’s saved flag](https://github.com/Dawit30/liwa-tatweer/blob/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa/app/api/talent/notify/route.ts#L40-L76) distinguishes server storage from local-only requests. |
| Offline use | The production service worker caches eligible pages and assets. Cart data stays on the device. | Cached information can be stale. New orders, refreshed status and cloud AI need connectivity. |

**Local evidence.** Type checking and a production build passed on reconstructed source with a placeholder database and sample fallback. All 702 ordered pairs of distinct road nodes produced paths with the expected endpoints and positive length. This checks route geometry only. It does not establish field accuracy or optimality.

[Reviewed GitHub revision aa32b453](https://github.com/Dawit30/liwa-tatweer/tree/aa32b453bc4dd675d710a3af27da65004bfb6836/pwa)
