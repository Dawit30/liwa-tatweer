# Hayyak: system architecture

**Farm-to-camper marketplace for the Liwa International Festival (11 Dec 2026 – 2 Jan 2027), Al Dhafra, Abu Dhabi.**
Tatweer Hackathon, Edition 2 (Al Dhafra) · Track 2: Community

Live app: https://liwa-tatweer-bmi1.vercel.app · Code: https://github.com/Dawit30/liwa-tatweer (app in `pwa/`) · Farmer bot: [@liwaprojbot](https://t.me/liwaprojbot)

> Written from the code on `main` at commit `a0c932b` (19 Dec 2026, after PR #23 "Rename the app from LIWA to Hayyak"). Some internal IDs still say "liwa": the repo, Vercel project, bot username, order refs (`LW-…`), storage key `liwa:v1` and service-worker cache `liwa-v7`. They are the same system.

---

## Contents

1. [Summary](#1-summary)
2. [The system at a glance](#2-the-system-at-a-glance)
3. [Who uses what](#3-who-uses-what)
4. [Technology stack](#4-technology-stack)
5. [Layered architecture](#5-layered-architecture)
6. [End-to-end flows](#6-end-to-end-flows)
7. [Order lifecycle](#7-order-lifecycle)
8. [Data model](#8-data-model)
9. [Security and trust](#9-security-and-trust)
10. [Offline and weak-signal design](#10-offline-and-weak-signal-design)
11. [Deployment and configuration](#11-deployment-and-configuration)
12. [What is live, what is sample data, what needs setup](#12-what-is-live-what-is-sample-data-what-needs-setup)
13. [Known limits and roadmap](#13-known-limits-and-roadmap)
14. [Code map](#14-code-map)

---

## 1. Summary

**Problem.** Small farms and home producers in Al Dhafra (Madinat Zayed, Mirfa, Ghayathi…) are 80–150 km from Liwa. To sell to festival visitors they have to travel and staff a stall. Visitors can't see what's available before they pack, and the connection ends when the festival ends.

**Solution.** Hayyak has three interfaces that share one database:

| Part | Who | How |
|---|---|---|
| **Visitor app** | Visitors and campers | Installable mobile web app (PWA), Arabic + English, works offline after first load. Browse farms, pre-order, get a QR pickup code, track the order, navigate the festival map, ask the AI guide Abdullah, book a translator or photographer. |
| **Farmer assistant** | Farmers | A Telegram bot. No app, no login, no typing required. Send a photo or an Arabic/English voice note → AI drafts a bilingual listing → farmer taps **Yes** → it is live. Orders arrive in Telegram with **Confirm / Can't fulfil**. |
| **Pickup hub** | Hub staff | One shared collection point near the camps. Farmers drop off pre-ordered stock; staff use `/hub` on a tablet to scan the visitor's QR, take payment (card, NFC tap, cash) and mark orders collected. A daily summary shows what each farm is owed. |

> *"The farmer never travels, never types, and is never forgotten."*

---

## 2. The system at a glance

![Hayyak system overview](hayyak-system-overview.png)

([Detailed diagram (SVG)](hayyak-architecture.svg))

The numbers 1–9 on the arrows are the full loop: a farmer lists a product → a visitor orders it → the farmer confirms → the hub hands it over. Section 6 explains each step in detail.

---

## 3. Who uses what

| Actor | Interface | Sign-in | What they can do |
|---|---|---|---|
| Visitor / camper | PWA (phone browser or installed) | Supabase Auth: email + password (Google optional) | Browse, follow farms, order, cancel while pending, track, map, Abdullah, Talent bookings |
| Farmer / producer | Telegram bot @liwaprojbot | Telegram chat id linked to a `farmers` row (first `/start`, or a deep link with a one-time `link_token`) | Create a farm, list products by photo or voice, update stock by voice, confirm or decline orders, `/orders` "what to bring" list |
| Hub staff | `/hub` on a tablet | Supabase Auth **and** a row in `hub_staff` (added by hand in SQL) | See all orders by farm, mark ready, scan QR, take payment, collect, daily payout summary |
| Talent provider (translator / photographer) | Private inbox link `/talent/inbox/<id>?key=…` | No account: a signed link key (HMAC-SHA256) | See booking requests, Accept / Decline / Completed |
| Organisers (optional) | Telegram chat set in `TALENT_NOTIFY_CHAT_ID` | – | Receive Talent booking alerts with the provider's inbox link |

---

## 4. Technology stack

| Layer | Technology | Why |
|---|---|---|
| Front end | Next.js 16 (App Router), React 19, TypeScript 5.9, plain CSS, system fonts | One codebase for the visitor app, hub dashboard and API. No UI libraries, so it loads fast on a weak desert signal. |
| App type | PWA: web manifest + custom service worker (`public/sw.js`) | Installs from the browser (no app store); works offline after first load. |
| Hosting | Vercel (project `liwa-tatweer-bmi1`, root directory `pwa`) | Auto-deploys `main`; preview URL for every pull request; serverless API routes. |
| Database | Supabase Postgres with Row Level Security, SQL functions (RPCs), triggers | Security and pricing rules live in the database, not the browser. |
| Auth | Supabase Auth (`@supabase/ssr`, cookie sessions) | Visitors and hub staff. Farmers don't use it. |
| File storage | Supabase Storage, public bucket `product-images` (max 10 MB, JPEG/PNG/WebP) | Farmer photos from Telegram. |
| Farmer channel | Telegram Bot API, webhook to `/api/telegram` | Free, already on farmers' phones, voice-first, inline buttons. |
| AI (language + vision) | Google Gemini via `@google/genai` (default model `gemini-3.6-flash`) with JSON schemas validated by `zod` | Photo → listing draft, voice transcript → listing or stock change, Abdullah's answers. |
| Speech to text | ElevenLabs Scribe (`scribe_v3`) | Farmers' Arabic/English voice notes. |
| Text to speech | ElevenLabs (`eleven_multilingual_v2`, voice "Khalifa Emirati", 128 kbps) | Abdullah's Gulf-Arabic and English voice. |
| QR | `qrcode` (generate), `BarcodeDetector` + `jsQR` fallback (scan) | Pickup code; scanning works on iPhone too. |
| Device APIs | Geolocation, DeviceOrientation (compass), camera (`getUserMedia`), Web Speech | Map GPS dot, heading-up view, AR arrow, voice questions. |

---

## 5. Layered architecture

```mermaid
flowchart TB
  subgraph Clients["Clients"]
    direction LR
    PWA["Visitor PWA<br/>phone browser / installed"]
    HUB["/hub dashboard<br/>tablet"]
    TGAPP["Telegram app<br/>farmer's phone"]
    INBOX["Talent inbox link<br/>provider's phone"]
  end

  subgraph Device["On the visitor's device"]
    direction LR
    SW["Service worker liwa-v7<br/>pages, assets, voice clips"]
    LS["localStorage liwa:v1<br/>language, cart, order copies, contact"]
    LS2["localStorage liwa:talent:v1<br/>Talent bookings"]
    SENS["GPS · compass · camera · mic"]
  end

  subgraph Vercel["Vercel · Next.js 16 App Router"]
    direction TB
    PROXY["proxy.ts<br/>session refresh + route guard"]
    PAGES["Pages<br/>/welcome /auth / /farms /products /checkout<br/>/orders /map /talent /profile /hub"]
    subgraph API["API routes (server only)"]
      direction LR
      R1["/api/telegram"]
      R2["/api/orders/notify"]
      R3["/api/guide"]
      R4["/api/tts"]
      R5["/api/talent/notify<br/>/status /inbox"]
    end
  end

  subgraph Supa["Supabase"]
    direction LR
    AUTH["Auth"]
    PG[("Postgres + RLS<br/>tables, RPCs, triggers")]
    ST["Storage<br/>product-images"]
  end

  subgraph Ext["External services"]
    direction LR
    TGAPI["Telegram Bot API"]
    GEM["Google Gemini"]
    STT["ElevenLabs Scribe"]
    TTS["ElevenLabs TTS"]
  end

  PWA --- SW & LS & LS2 & SENS
  PWA --> PROXY --> PAGES
  HUB --> PROXY
  INBOX --> PAGES
  PWA -. "supabase-js, publishable key, RLS" .-> PG
  HUB -. "supabase-js as staff: hub RPCs" .-> PG
  PWA --> AUTH
  PAGES -->|"catalogue read, cached 60 s"| PG
  PWA --> R2 & R3 & R4 & R5
  INBOX --> R5
  TGAPP <--> TGAPI
  TGAPI -->|"webhook + secret header"| R1
  R1 & R2 & R5 -->|"sendMessage, buttons"| TGAPI
  R1 --> STT
  R1 --> GEM
  R3 --> GEM
  R4 --> TTS
  R1 -->|"service role"| PG
  R1 --> ST
  R2 -->|"service role"| PG
  R5 -->|"service role"| PG
```

**Two ways to reach the database:**

| Path | Key | Used by | Protection |
|---|---|---|---|
| Browser → Supabase directly | Publishable key + the user's session | Checkout (`place_order`), order status, follows, profile, hub RPCs | Row Level Security on every table; SQL functions check the caller |
| Server route → Supabase | Secret (service role) key, only in Vercel server code | Telegram bot, order alerts, Talent bookings | Only reachable through API routes that check a webhook secret, a signed-in user or a signed link |

---

## 6. End-to-end flows

### 6.1 Farmer joins (Telegram)

```mermaid
sequenceDiagram
  autonumber
  actor F as Farmer
  participant T as Telegram
  participant W as /api/telegram
  participant DB as Supabase (service role)
  F->>T: /start (or t.me/liwaprojbot?start=<link_token>)
  T->>W: webhook POST + secret header
  W->>W: check secret (timing-safe), reply 200 at once, work runs after()
  alt deep link with link_token
    W->>DB: farmers.telegram_chat_id = chat, link_token cleared (one-time)
  end
  W->>T: "English / العربية" buttons
  F->>T: picks a language
  W->>DB: telegram_sessions.language, step = farm_name (or photo if a farm exists)
  F->>T: farm name
  W->>DB: insert farmers + farms rows, step = photo
  W->>T: "Send a photo of a product, or a voice note"
```

- Conversation state lives in `telegram_sessions` (`step`, `draft` JSON). Steps: `language → farm_name → photo → analyzing → review → edit:<field> → publishing`, plus `stock` / `stock_qty` for voice stock updates.
- A step "claim" (`update … where step in (…)`) stops two Telegram retries or double taps from running the same action twice.
- `/language`, `/cancel`, `/help` and `/orders` work at any step.

### 6.2 Listing a product with a photo

```mermaid
sequenceDiagram
  autonumber
  actor F as Farmer
  participant T as Telegram
  participant W as /api/telegram
  participant G as Gemini
  participant DB as Supabase
  F->>T: product photo (caption may give price or quantity)
  T->>W: webhook
  W->>T: download the photo
  W->>G: image + caption + category list, strict JSON schema
  G-->>W: name EN/AR, description EN/AR, category, unit, suggested price
  W->>W: remove "organic / certified / ADAFSA" wording (EN + AR)
  W->>DB: session step = review, draft saved
  W->>T: read-back in the farmer's language + [Yes] [No] [Edit]
  alt Edit
    F->>T: choose a field (name, price, unit, category, quantity…) and send the new value
    W->>T: updated read-back
  end
  F->>T: Yes
  alt price or quantity missing
    W->>T: asks for it. Nothing is published yet
  else complete
    W->>DB: photo to Storage product-images/<farm>/<uuid>
    W->>DB: insert products (slug p-xxxx, is_available, is_organic = false)
    W->>W: revalidatePath("/") so visitors see it right away
    W->>T: "Published" + "Send another"
  end
```

### 6.3 Listing or stock update with a voice note

```mermaid
sequenceDiagram
  autonumber
  actor F as Farmer
  participant W as /api/telegram
  participant S as ElevenLabs Scribe
  participant G as Gemini
  participant DB as Supabase
  F->>W: voice note (max 120 s), e.g. "I have 20 kg of Khalas at 40 dirhams"
  W->>S: audio + language
  S-->>W: transcript
  W-->>F: "I heard: …"
  W->>G: transcript + this farm's products + categories
  G-->>W: intent = new_listing / stock_update / unclear (+ a question if unsure)
  alt new_listing
    W-->>F: draft read-back + [Yes][No][Edit]. Same rules as photo (6.2)
  else stock_update
    W-->>F: "Set Khalas to 20 kg?" [Yes][No]
    F->>W: Yes
    W->>DB: products.stock_quantity updated, page revalidated
  else unclear
    W-->>F: asks again. Nothing changes
  end
```

### 6.4 Visitor signs in and browses

```mermaid
sequenceDiagram
  autonumber
  actor V as Visitor
  participant P as proxy.ts
  participant PG as Pages (server)
  participant DB as Supabase
  V->>P: opens the app
  P->>DB: getClaims() checks and refreshes the session cookie
  alt signed out
    P-->>V: redirect to /welcome (Abdullah greeter: Start as a Visitor / Start as a Farmer → Telegram)
    V->>DB: sign up / sign in (Supabase Auth), profile row created by trigger
  end
  V->>PG: / , /farms, /farms/[id], /products/[id]
  PG->>DB: farms + products + categories (public read policy), cached 60 s, tag "catalogue"
  alt database unreachable
    PG-->>V: labelled sample catalogue (lib/data.ts)
  end
  PG-->>V: live listings incl. new Telegram products, bulk tiers, Camp Box
  V->>V: cart in localStorage (survives reloads and offline)
```

### 6.5 Checkout and order creation

```mermaid
sequenceDiagram
  autonumber
  actor V as Visitor
  participant App as PWA (lib/store.tsx)
  participant DB as Supabase (RLS, as the visitor)
  participant N as /api/orders/notify
  V->>App: name, UAE mobile, pickup slot, Pay online (Test mode) or Pay at hub
  App->>App: makes the ref LW-YYMM-NNNN (the QR value)
  App->>DB: rpc place_order(items[slug, qty], payment, pickup, notes, ref, name, phone)
  DB->>DB: one transaction: checks sign-in and products, one pending order per farm
  DB->>DB: triggers: unit_price taken from products, total = Σ qty × price
  DB-->>App: order ids
  App->>N: POST { ref } (best effort · the hub sees the order anyway)
  App-->>V: order page: QR code (ref only), status tracker, Add to calendar, Open in Maps, Navigate to hub
```

- **The browser never sets prices or totals.** RLS lets a visitor insert only `pending` + `unpaid` orders for themselves, and lets them change an order only to `cancelled` while it is pending.
- One cart with three farms gives three `orders` rows with the **same `ref`**. Each farm gets its own order; the visitor and the hub use one QR.
- "Pay online" is **Test mode**: nothing is charged; it is recorded as `payment_method = online`.

### 6.6 Farmer gets the order and confirms

```mermaid
sequenceDiagram
  autonumber
  participant N as /api/orders/notify
  participant DB as Supabase
  participant T as Telegram
  actor F as Farmer
  actor V as Visitor
  N->>DB: as the visitor (RLS): do orders with this ref belong to me?
  N->>DB: service role: set farmer_notified_at where null (each order is sent only once)
  N->>T: per farm: items, customer name, amount, paid online / pay at hub, drop-off time (1 h before the slot) + [Confirm] [Can't fulfil]
  T-->>F: alert in Arabic or English
  F->>T: Confirm (or Can't fulfil)
  T->>DB: via /api/telegram: only that farm's farmer, only if still pending
  DB->>DB: status confirmed (or cancelled · refunded if it had been paid)
  DB->>DB: notifications row for the visitor
  V->>DB: order page reads the status by ref
  F->>T: /orders → one list of everything to bring for today and tomorrow
```

If the send fails, `farmer_notified_at` is cleared so it can be sent again. Farmers without a linked Telegram chat get no alert, but their orders still appear on `/hub`.

### 6.7 Pickup at the hub

```mermaid
sequenceDiagram
  autonumber
  actor F as Farmer
  actor S as Hub staff
  participant H as /hub
  participant DB as Supabase
  actor V as Visitor
  H->>DB: orders for today and tomorrow, by farm (policy: is_hub_staff())
  F->>S: drops off stock ("To receive" tab)
  S->>H: Mark ready
  H->>DB: rpc hub_mark_ready(order): staff only, pending/confirmed → ready
  V->>S: shows the QR code
  S->>H: scan (BarcodeDetector / jsQR) or type the ref
  S->>H: payment: card, NFC tap or cash (already paid online in Test mode → no charge)
  H->>DB: rpc hub_collect(ref, method)
  DB->>DB: locks the ref's rows (two desks can't both collect), refuses if already collected
  DB->>DB: every non-cancelled order with that ref → completed, paid, collected_at
  H-->>S: "Collected"
  S->>H: Summary tab: amount owed per farm today → manual payout
```

### 6.8 Abdullah, the AI guide

```mermaid
sequenceDiagram
  autonumber
  actor V as Visitor
  participant A as Abdullah (floating guide)
  participant G as /api/guide
  participant AI as Gemini
  participant TT as /api/tts
  participant E as ElevenLabs TTS
  V->>A: types or speaks a question (browser speech recognition)
  A->>G: { lang, last 12 turns, state: page, cart, own orders }
  G->>G: signed-in only, zod check, 10 per user/min, 60/min overall
  G->>AI: question + Hayyak knowledge only: catalogue, Camp Box, hub, pickup times, Talent, map places, visitor's own orders
  AI-->>G: { reply ≤ 190 characters, up to 3 links }
  G->>G: keeps only links to real app pages
  G-->>A: reply + "take me there" buttons
  A->>TT: reply text
  TT->>E: Khalifa Emirati voice, 128 kbps (server key, cached, rate-limited)
  E-->>A: mp3 · mouth frames move with the audio
  Note over A: Offline, no key or an error: shortcut buttons, recorded clips or the phone's own voice
```

### 6.9 Festival map and walking guidance (runs on the device)

```mermaid
flowchart LR
  GPS["GPS watchPosition"] --> POS["Position on the map<br/>GEO anchor (estimated)"]
  CMP["Compass<br/>DeviceOrientation"] --> HEAD["Heading-up view"]
  POS --> ROUTE["Walking route on the festival paths<br/>60+ places, hub pin"]
  ROUTE --> TURN["Turn hints · ETA 'N min · arrive HH:MM'<br/>off-route re-routing · arrival"]
  HEAD --> V3D["Tilted 3D view<br/>plain SVG, no map tiles"]
  CAM["Camera"] --> AR["AR arrow over the camera view"]
  TURN --> VOICE["Abdullah speaks the turns<br/>24 offline clips EN/AR, live TTS for place names"]
  DEMO["Demo mode: tap to place,<br/>Simulate walk"] --> POS
```

No map tiles and no map API key are needed, so the map keeps working with no signal. The map was traced from the official festival map; the GPS anchor and hub pin are **estimates**.

### 6.10 Hayyak Talent: book a translator or photographer

```mermaid
sequenceDiagram
  autonumber
  actor V as Visitor
  participant App as PWA
  participant N as /api/talent/notify
  participant DB as talent_bookings (service role)
  participant T as Telegram (organiser chat)
  actor P as Provider
  participant I as /api/talent/inbox
  V->>App: picks a provider (sample profile), date, time, 1–3 h, public meeting point, name, UAE mobile
  App->>App: saves the booking TL-YYMM-NNNN in localStorage (always works)
  App->>N: POST booking (signed-in, validated)
  N->>DB: insert (if the server key is set)
  N->>T: alert + the provider's private inbox link (if TALENT_NOTIFY_CHAT_ID is set)
  P->>I: opens /talent/inbox/<id>?key=<HMAC>
  I->>DB: lists that provider's bookings. Accept / Decline (pending) or Completed (accepted)
  App->>DB: /api/talent/status polls the visitor's own bookings → tracker updates
  V->>App: can cancel while pending or accepted
```

Only translators and photographers are offered, because tour guiding needs a DCT licence. Payment is "Pay in person · Test mode". If the database isn't set up, the feature runs on the device only, with a labelled demo answer button.

---

## 7. Order lifecycle

```mermaid
stateDiagram-v2
  [*] --> pending: place_order (visitor)
  pending --> confirmed: farmer taps Confirm (Telegram)
  pending --> cancelled: farmer taps Can't fulfil / visitor cancels
  pending --> ready: hub_mark_ready (stock arrived)
  confirmed --> ready: hub_mark_ready
  pending --> completed: hub_collect (QR scanned, payment taken)
  confirmed --> completed: hub_collect
  ready --> completed: hub_collect
  completed --> [*]
  cancelled --> [*]
```

| Field | Values | Set by |
|---|---|---|
| `status` | pending → confirmed → ready → completed, or cancelled | `place_order`, farmer (bot), `hub_mark_ready`, `hub_collect`, visitor cancel |
| `payment_method` | online (Test mode), cash, card | checkout; desk choice at collection |
| `payment_status` | unpaid → paid (at collection), refunded (paid then declined) | `hub_collect`, bot |
| `farmer_notified_at` | timestamp | `/api/orders/notify` (once per order) |
| `collected_at` | timestamp | `hub_collect` |

The visitor's tracker shows: Placed → Confirmed by farmer → Ready for pickup → Collected.

---

## 8. Data model

```mermaid
erDiagram
  auth_users ||--o| profiles : "id"
  profiles ||--o| hub_staff : "user_id"
  farmers ||--o{ farms : "farmer_id"
  farms ||--o{ products : "farm_id"
  categories |o--o{ products : "category_id"
  profiles ||--o{ orders : "visitor_id"
  farms ||--o{ orders : "farm_id"
  orders ||--o{ order_items : "order_id"
  products ||--o{ order_items : "product_id"
  farmers |o--o{ telegram_sessions : "farmer_id"
  profiles ||--o{ favorites : "visitor_id"
  farms ||--o{ favorites : "farm_id"
  profiles ||--o{ reviews : "visitor_id"
  farms ||--o{ reviews : "farm_id"
  farms ||--o{ visit_slots : "farm_id"
  visit_slots ||--o{ bookings : "slot_id"
  auth_users ||--o{ talent_bookings : "user_id"

  orders {
    uuid id PK
    uuid visitor_id FK
    uuid farm_id FK
    text ref "LW-YYMM-NNNN, shared per checkout"
    order_status status
    numeric total_amount "set by trigger"
    payment_method payment_method
    payment_status payment_status
    timestamptz pickup_time
    text contact_name
    text contact_phone
    timestamptz farmer_notified_at
    timestamptz collected_at
  }
  products {
    uuid id PK
    uuid farm_id FK
    text slug "app id, used at checkout"
    text name
    text name_ar
    numeric price
    text unit
    numeric stock_quantity
    text image_url
    bool is_available
    bool is_organic "always false"
  }
  farmers {
    uuid id PK
    bigint telegram_chat_id
    text link_token "one-time deep link"
    text language
  }
  talent_bookings {
    text id PK "TL-YYMM-NNNN"
    uuid user_id FK
    text provider_id
    date day
    text status
  }
```

| Table | Purpose | Who can access it |
|---|---|---|
| `profiles` | One per visitor, auto-created on sign-up (name, phone, language) | The owner |
| `farmers` | Farmer identity, Telegram chat, deep-link token | Service role only (the bot) |
| `farms`, `products`, `categories` | Public catalogue | Everyone reads; only the bot writes |
| `orders`, `order_items` | One order per farm per checkout | Visitor: own rows (create pending, cancel pending). Hub staff: read all. Bot: confirm/decline |
| `notifications` | Messages to visitors (e.g. "farmer confirmed") | The recipient |
| `favorites`, `reviews` | Followed farms; ratings (a trigger updates the farm's rating) | The owner; reviews are public to read |
| `telegram_sessions` | Bot conversation state per chat | Service role only |
| `hub_staff` | Who may open `/hub` | No API access; checked by `is_hub_staff()` |
| `talent_bookings` | Talent requests and status | Service role only, through `/api/talent/*` |
| `visit_slots`, `bookings` | Farm visits (schema ready, no UI yet; roadmap) | Owner policies |

**SQL functions:** `place_order` (security invoker, so RLS still applies), `hub_mark_ready`, `hub_collect`, `is_hub_staff` (security definer, staff-checked), plus triggers that set the item price from the product, recompute order totals, check the item belongs to the order's farm, update farm ratings, create profiles and stamp `updated_at`.

**Migrations** (`pwa/supabase/migrations/`): `000001` schema · `000002` RLS · `000003` place_order · `000004` Telegram bot · `000005` hub · `000006` order alerts · `000007` live catalogue · `000008` Talent bookings.

---

## 9. Security and trust

| Concern | How Hayyak handles it |
|---|---|
| Who is signed in | `proxy.ts` verifies the JWT with `getClaims()` on every request and refreshes the cookie. Public routes: `/welcome`, `/auth`, `/farmer`, `/offline`, `/talent/inbox`. Everything else redirects signed-out users. |
| Price tampering | The browser sends product slugs and quantities only. Triggers take the price from `products` and compute totals. |
| Seeing other people's data | RLS on every table: visitors see only their own profile, orders, items, favorites, notifications. |
| Hub actions | `hub_staff` has no API policies; `is_hub_staff()` is checked inside `hub_mark_ready` / `hub_collect`. `hub_collect` refuses "online" as a desk method. |
| Double pickup | `hub_collect` locks the ref's rows (`for update`) and refuses a ref that is already completed. |
| Fake Telegram calls | `/api/telegram` requires `X-Telegram-Bot-Api-Secret-Token`, compared in constant time. |
| Farmer answering someone else's order | The bot checks the order belongs to that farmer's farm and is still pending. |
| Duplicate alerts | `farmer_notified_at` is claimed before sending. |
| Talent inbox | The link key is an HMAC of the provider id (`TALENT_INBOX_SECRET`), compared in constant time. Only allowed status moves (pending → accepted/declined, accepted → completed). |
| Secrets | Bot token, Supabase secret key, Gemini and ElevenLabs keys are Vercel server env vars only. The browser only has the publishable Supabase key. |
| Abuse and cost | `/api/guide` 10 questions per user per minute (60 overall); `/api/tts` 8 per user (40 overall), cached; voice notes limited to 120 s. |
| AI safety | Strict JSON schemas (zod). Gemini is told never to claim organic/certified/ADAFSA, and a filter strips those words in English and Arabic anyway. If the AI is unsure, it asks. **Nothing is published without the farmer's Yes**, and price + quantity must come from the farmer. Abdullah answers only from Hayyak data, and his links are checked against real pages. |
| Personal data in the QR | The QR holds the order reference only. |
| Payments | Online payment is **Test mode**. Real money is taken only at the hub (card, NFC tap, cash). Farmer payouts are manual, from the daily summary. |

---

## 10. Offline and weak-signal design

The Moreeb Dune area has weak mobile signal, so the app is built to keep working without it.

| Works offline (after the first visit) | Needs a connection |
|---|---|
| Pages and app shell (service worker precaches them) | Placing an order (`place_order`) |
| Cart, language, saved contact, copies of your orders (localStorage) | Live order status |
| QR pickup code for orders already placed | Farmer Telegram alerts |
| Festival map, routing, ETA, 3D view, AR arrow (no map tiles) | Abdullah's AI answers and live voice |
| Abdullah's 24 recorded voice clips (EN/AR) | New listings from Telegram |
| Talent bookings stored on the device | Talent provider replies |

Service-worker strategy: hashed static files cache-first; pages network-first, falling back to the cache and then `/offline`; other files stale-while-revalidate. Farmers only need Telegram, which handles poor connections itself and queues messages.

---

## 11. Deployment and configuration

```mermaid
flowchart LR
  DEV["GitHub PR"] -->|"preview URL per branch"| PREV["Vercel preview"]
  DEV -->|"merge to main"| PROD["Vercel production<br/>liwa-tatweer-bmi1.vercel.app"]
  PROD --> SUPA["Supabase project<br/>ap-northeast-2"]
  TG["Telegram setWebhook<br/>message + callback_query, secret token"] --> PROD
```

**Environment variables** (Vercel → Production and Preview; names only, values are never in the repo):

| Name | Used for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Everything (public; RLS protects the data) |
| `SUPABASE_SECRET_KEY` | Bot, order alerts, Talent (server only) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_BOT_USERNAME` | Farmer bot, alerts, "Start as a Farmer" link |
| `GEMINI_API_KEY` (`GEMINI_MODEL` optional) | Listing drafts, voice parsing, Abdullah |
| `ELEVENLABS_API_KEY` (`ELEVENLABS_STT_MODEL`, `ELEVENLABS_VOICE_ID`, `ELEVENLABS_TTS_MODEL` optional) | Voice notes, Abdullah's voice |
| `TALENT_NOTIFY_CHAT_ID`, `TALENT_INBOX_SECRET` (optional) | Talent alerts and inbox links |
| `NEXT_PUBLIC_AUTH_GOOGLE` (optional) | Shows Google sign-in |

**Run locally:** Node 20.9+, `cd pwa && npm install && cp .env.example .env.local` (fill in values), then `npm run dev`. The service worker only runs in a production build (`npm run build && npm start`).

---

## 12. What is live, what is sample data, what needs setup

| Area | Status |
|---|---|
| Visitor app: sign-in, browse, product, checkout, QR, tracker, EN/AR | Live, reads and writes Supabase |
| Live catalogue incl. Telegram listings | Live; falls back to labelled sample data if the DB is unreachable |
| Telegram bot: onboarding, photo/voice listing, stock update, order alerts | Live code; needs `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, Telegram keys |
| Hub dashboard | Live code; needs a `hub_staff` row |
| Festival map, AR, 3D, ETA, Simulate walk | Live, runs on the device. **GPS anchor and hub pin are estimates** |
| Abdullah AI guide | Live code; needs the Gemini + ElevenLabs keys. Recorded clips work without them |
| Hayyak Talent | Live. **Providers are fictional samples**; 3 of 6 portraits are AI-generated, the rest show initials. Inbox needs migration `000008` + server key |
| Sample farms (Nakhla Farm, Al Sidra Honey, Wadi Greens) | **Sample data**, labelled in the app. Real town names are used only as locations. Seed photos are from Wikimedia Commons (credits in `pwa/PHOTOS.md`) |
| Online payment | **Test mode**. Nothing is charged |

**Demo access for judges:** open https://liwa-tatweer-bmi1.vercel.app, tap **Start as a Visitor** and **sign up** with any email and password. That gives the full visitor app: browse, order (Test mode), QR, map, Abdullah, Talent. To try the farmer side, tap **Start as a Farmer** (opens @liwaprojbot in Telegram). The `/hub` dashboard opens only for accounts the team has added to `hub_staff`.

---

## 13. Known limits and roadmap

**Known limits (honest list)**
- Bulk-tier discounts and the Camp Box (AED 165) show in the cart, but the database prices items at the base price. The Camp Box goes into the order notes, so the hub total can differ from the cart total.
- A cart with only a Camp Box creates no database order (the box has no product row yet).
- `hub_mark_ready` also accepts pending orders (staff can mark ready before the farmer confirms).
- Sample farms have no Telegram chat until linked with a `link_token`.
- Not yet tested on site: real GPS/compass/AR at the festival, iOS audio on every phone, live end-to-end order with a real farmer chat.
- The free tiers have limits (ElevenLabs credits, a Supabase project that pauses when idle).

**Roadmap (not built)**
- NFC treasure hunt: tags at farms and heritage spots → points → reward redeemed at the hub.
- Farm Trails: farm visit booking controlled by the farmer in Telegram (`visit_slots` and `bookings` tables already exist).
- Real payments and automatic farmer payouts; bulk prices and Camp Box in the database.
- Reorder after the festival, seasonal alerts (Ramadan, Eid, Liwa Dates Festival), delivery to cities.
- Talent providers sign up through the bot; licensed guides only.
- Living Label (QR on each pack → the farmer's story), verified buyer video reviews.
- Business model idea: 5–10% commission per order; sponsored hubs later.

---

## 14. Code map

| Concern | Files |
|---|---|
| Route guard | `pwa/proxy.ts` |
| Telegram webhook and bot | `app/api/telegram/route.ts`, `lib/telegram/bot.ts` (flow), `ai.ts` (Gemini), `stt.ts` (Scribe), `orders.ts` (alerts, confirm, `/orders`), `copy.ts` (EN/AR text), `api.ts` |
| Catalogue | `lib/catalogue.ts` (live, cached 60 s), `lib/data.ts` (sample fallback, stories, bulk tiers, Camp Box, slots, hub) |
| Visitor data and checkout | `lib/db.ts`, `lib/store.tsx`, `components/views/CheckoutView.tsx`, `OrderView.tsx` |
| Order alerts | `app/api/orders/notify/route.ts` |
| Hub | `app/hub/page.tsx`, `components/views/HubView.tsx`, `lib/hub.ts`, `components/QrScanner.tsx` |
| Abdullah | `components/AbdullahGuide.tsx`, `components/Abdullah.tsx`, `app/api/guide/route.ts`, `lib/guideAI.ts`, `app/api/tts/route.ts`, `public/audio/`, `public/abdullah/` |
| Map | `components/views/MapView.tsx`, `components/map/*`, `lib/festivalMap.ts` |
| Talent | `app/talent/*`, `app/api/talent/{notify,status,inbox}`, `lib/talent.ts`, `lib/talentServer.ts`, `lib/useTalentBookings.ts` |
| Offline / PWA | `public/sw.js`, `app/precache-manifest`, `app/manifest.ts`, `app/offline` |
| Database | `pwa/supabase/migrations/*.sql`, `pwa/supabase/seed.sql` |
