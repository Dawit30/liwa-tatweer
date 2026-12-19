# Hayyak (حياك)

**Discover locally. Order directly. Collect conveniently. Stay connected.**

Hayyak is a farm-to-camper marketplace for the **Liwa International Festival** (11 Dec 2026 – 2 Jan 2027) in Al Dhafra, Abu Dhabi. Small farms and home producers sell to festival visitors **without travelling or running a stall**. Visitors pre-order in a mobile web app and collect everything at **one pickup hub** near the camps. Farmers never install an app: they use a **Telegram bot** and can list products with a photo or an Arabic voice note.

> *"The farmer never travels, never types, and is never forgotten."*

**Tatweer Hackathon, Edition 2 (Al Dhafra) · Track 2: Community**

| | |
|---|---|
| 🌐 **Live app** | https://liwa-tatweer-bmi1.vercel.app (sign up with any email to try it) |
| 🤖 **Farmer bot** | [@liwaprojbot](https://t.me/liwaprojbot) on Telegram |
| 🧩 **Code** | [`pwa/`](pwa/), a Next.js app (setup guide: [`pwa/README.md`](pwa/README.md)) |
| 🏗️ **Full architecture** | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| 🎬 **Prototype & demo video** | [Clickable prototype](https://dawit30.github.io/liwa-tatweer/) · [`liwa-demo.mov`](liwa-demo.mov) |

> The project was first called **LIWA** and was renamed **Hayyak**. Some internal names still say "liwa": the repository, the bot username, order codes (`LW-…`) and cache keys. It is the same system.

---

## Contents

1. [The problem](#1-the-problem)
2. [Our solution](#2-our-solution)
3. [How it works (architecture)](#3-how-it-works-architecture)
4. [The core loop, step by step](#4-the-core-loop-step-by-step)
5. [Features](#5-features)
6. [Try it yourself](#6-try-it-yourself)
7. [Technology stack](#7-technology-stack)
8. [Security and trust](#8-security-and-trust)
9. [What is live and what is sample data](#9-what-is-live-and-what-is-sample-data)
10. [Changes since Milestone 3](#10-changes-since-milestone-3)
11. [Run it locally](#11-run-it-locally)
12. [Repository map](#12-repository-map)
13. [Roadmap](#13-roadmap)
14. [AI tools used](#14-ai-tools-used)

---

## 1. The problem

- **Farmers are far away.** Producers in Madinat Zayed (84 km), Mirfa (132 km) and Ghayathi (146 km) can only sell to festival visitors by travelling to Liwa and staffing a stall.
- **Visitors can't plan.** Campers can't see what local produce is available before they pack.
- **The connection ends.** When the festival ends, the link between producer and customer is lost.
- **Weak signal.** The festival site in the desert (Moreeb Dune area) has weak mobile coverage, so ordinary apps struggle.

## 2. Our solution

Three simple interfaces share one system:

| Who | What they use | What they do |
|---|---|---|
| 👨‍🌾 **Farmer** | **Telegram bot.** No app, no login, no typing needed | Sends a photo or a voice note → AI writes a bilingual listing → farmer taps **Yes** → it is live. Orders arrive in Telegram with **Confirm / Can't fulfil**. |
| 🏕️ **Visitor** | **Hayyak web app.** Installable, Arabic + English, works offline | Browses farms, orders from several farms at once and gets **one QR code**. Asks **Abdullah**, the AI guide, and walks to the hub with the festival map. |
| 🧑‍💼 **Hub staff** | **`/hub` dashboard** on a tablet | Scans the visitor's QR, takes payment (card, NFC tap or cash), hands over the order and sees each farm's daily total for payout. |

---

## 3. How it works (architecture)

![Hayyak system architecture](docs/hayyak-architecture-simple.png)

**Three users → one server → one database, with AI to help.**

- **Hayyak server: Next.js on Vercel.** One app runs the farmer bot, the visitor app and the hub dashboard. All secret keys stay on the server.
- **Supabase: one shared database (PostgreSQL).** Stores farms, products and orders, handles sign-in and per-user access rules, and keeps the farmers' photos. **The database sets prices and totals**, so a phone can't change them.
- **AI services.** **Google Gemini** turns a photo or a voice note into a listing and answers visitors' questions. **ElevenLabs** turns voice notes into text and gives Abdullah his Emirati voice.

```mermaid
flowchart LR
  F["👨‍🌾 Farmer<br/>Telegram"] <--> S
  V["🏕️ Visitor<br/>Hayyak app"] <--> S
  H["🧑‍💼 Hub staff<br/>/hub"] <--> S
  S["Hayyak server<br/>Next.js on Vercel"] <--> D[("Supabase<br/>database")]
  S <--> A["AI<br/>Gemini · ElevenLabs"]
```

<details>
<summary><b>Detailed technical diagram (click to open)</b></summary>

![Detailed Hayyak architecture](docs/hayyak-architecture.png)

Layers: clients → edge & security (session check, webhook secret, signed links) → Next.js pages, API routes and business logic → Supabase Auth, PostgreSQL with Row Level Security and SQL rules, Storage → external services (Telegram Bot API, Gemini, ElevenLabs). Full explanation, with 14 diagrams: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Judges’ guide: [`JUDGES.md`](JUDGES.md).

</details>

---

## 4. The core loop, step by step

| Step | What happens | What the system does |
|---|---|---|
| **1. Farmer lists** | The farmer sends a photo, or says in Arabic: *"عندي عشرين كيلو تمر خلاص، الكيلو بأربعين درهم"* (20 kg of Khalas dates at AED 40/kg). | Telegram forwards it to our server. A voice note is turned into text by ElevenLabs. |
| **2. AI drafts, farmer approves** | The bot reads back a bilingual listing: **Yes / No / Edit**. | Gemini writes the draft. Words like "organic" or "certified" are removed. **Nothing goes live until the farmer taps Yes** and price and quantity are set. |
| **3. Visitor orders** | The visitor picks products from several farms, a pickup time and a payment option (pay at the hub, or online in **Test mode**). | The database creates one order per farm with **one shared QR code** and calculates the prices itself. |
| **4. Farmer confirms** | Each farmer gets their part of the order in Telegram: **Confirm / Can't fulfil**, plus a drop-off time. | The status updates and the visitor sees it on their order page. `/orders` in the bot lists what to bring. |
| **5. Hub hands over** | The visitor shows the QR at the hub. Staff take payment and hand over the items. | The database marks the order collected and refuses to collect the same code twice. A daily summary shows what each farm is owed. |

---

## 5. Features

### 🏕️ Visitor app
- Sign up / sign in (email + password)
- Home, farm explorer with search and filters, farm profiles with the farmer's story, follow farms
- Product pages with **bulk prices** (e.g. Khalas: 1–4 kg AED 40, 5 kg+ AED 36, 10 kg+ AED 34) and the **Camp Box for Six** (AED 165)
- Checkout grouped by farm, UAE mobile check, 4 pickup time slots, pay at hub or online (**Test mode**)
- Order page: **QR pickup code**, live status tracker, Add to calendar, Open in Maps, Navigate to hub
- **Arabic and English** with right-to-left layout
- **Installable** from the browser and **works offline** after the first visit

### 🤖 Farmer Telegram bot
- Choose English or العربية, then name your farm
- **Photo → AI listing** (name, description, category, unit, suggested price) → Yes / No / Edit
- **Voice note → new listing or stock update** ("I have 20 kg of Khalas left")
- Order alerts with **Confirm / Can't fulfil**, and `/orders` "what to bring" list
- `/language`, `/cancel`, `/help` at any time

### 🧑‍💼 Pickup hub (`/hub`)
- Today's and tomorrow's orders by farm, "To receive" list
- **QR scanner** (works on iPhone too) or type the order code
- Take payment (card, NFC tap, cash), mark collected; a code can't be collected twice
- Daily amount owed per farm, for manual payout

### 🗺️ Festival map (`/map`)
- Map traced from the official festival map: 60+ places and the pickup hub
- **Live GPS dot**, walking route, turn hints, **ETA and arrival time**, re-routing if you go off route
- **Tilted 3D view**, and an **AR arrow** over the camera view
- Works **without internet** (no map tiles); **Simulate walk** for demos

### 🧔 Abdullah, the Emirati AI guide
- A floating helper on every visitor screen, drawn from the team's own artwork
- Ask by typing or speaking; answers come **only from Hayyak data**, with "take me there" buttons
- Speaks Gulf Arabic and English (ElevenLabs voice), with recorded clips that also work offline

### 📸 Hayyak Talent
- Book a local **translator or photographer** by date, time, duration and a public meeting point
- The provider accepts or declines through a private link; the visitor sees the answer
- Only translators and photographers are offered, because tour guiding needs a DCT licence

---

## 6. Try it yourself

**As a visitor (about 2 minutes)**
1. Open **https://liwa-tatweer-bmi1.vercel.app** and tap **Start as a Visitor**.
2. **Sign up** with any email and password.
3. Open a farm → a product → add it to your order → **Checkout** → choose **Pay online (Test mode)** or **Pay at hub**.
4. See your **QR code** and order tracker.
5. Open the **Map**, pick the hub and tap **Simulate walk**. Try the 3D view.
6. Tap **Abdullah** and ask *"What honey is available?"*

**As a farmer**
1. On the welcome page tap **Start as a Farmer**, or open [@liwaprojbot](https://t.me/liwaprojbot).
2. Choose a language, name your farm, then send a product photo or a voice note.
3. Check the draft and tap **No** to finish without publishing, or **Yes** to publish it.

**Hub dashboard:** `/hub` opens only for staff accounts that the team has added.

---

## 7. Technology stack

| Part | Technology |
|---|---|
| App | **Next.js 16** (App Router), **React 19**, **TypeScript**, plain CSS |
| Offline / install | Progressive Web App: web manifest + service worker |
| Hosting | **Vercel** (every merge to `main` deploys automatically) |
| Database & sign-in | **Supabase**: PostgreSQL, Row Level Security, Auth, Storage |
| Farmer channel | **Telegram Bot API** (webhook) |
| AI | **Google Gemini** (`@google/genai`), **ElevenLabs** (speech-to-text and text-to-speech) |
| Validation | **zod** schemas, SQL checks |
| QR | `qrcode` to create codes; `BarcodeDetector` + `jsqr` to scan them |

---

## 8. Security and trust

| Rule | How it is enforced |
|---|---|
| ✅ Nothing goes live without the farmer's **Yes** | The bot only publishes after Yes, with price and quantity set |
| ✅ Prices can't be faked | The browser sends only products and quantities; the **database** sets prices and totals |
| ✅ Each user sees only their own data | **Row Level Security** on every table; hub actions check staff membership |
| ✅ No double pickup | The database locks the order and refuses a code that was already collected |
| ✅ Secrets stay secret | API keys live only on the server (Vercel); the browser gets only a public key |
| ✅ Only real messages from Telegram | The webhook checks a secret header |
| ✅ No false claims | AI output never says "organic", "certified" or "ADAFSA verified" |
| ✅ No real money online | Online payment is **Test mode**; money is taken only at the hub |
| ✅ Private QR | The QR holds only the order code, no personal data |
| ✅ Fair use | Rate limits on the AI guide and voice |

---

## 9. What is live and what is sample data

| Area | Status |
|---|---|
| Visitor app, checkout, QR, order tracking | **Live.** Reads and writes the Supabase database |
| Farmer bot (photo/voice listing, order alerts) | **Live code.** Needs the Telegram, Gemini and ElevenLabs keys |
| Hub dashboard | **Live code.** Needs a staff account |
| Festival map, AR, 3D, ETA | **Live**, runs on the phone. GPS anchor and hub pin are **estimates** |
| Abdullah AI guide | **Live code.** Recorded clips always work; live answers need the AI keys |
| Hayyak Talent | **Live.** Providers are **fictional samples** |
| Demo farms (Nakhla Farm, Al Sidra Honey, Wadi Greens) | **Sample data**, labelled in the app. Real town names are used only as locations; photos from Wikimedia Commons ([credits](pwa/PHOTOS.md)) |
| Online payment | **Test mode.** Nothing is charged |

**Known limits:** bulk discounts and the Camp Box show in the cart but are not yet in the database totals. GPS/AR accuracy and a full order round trip with a real farmer have not yet been tested on site.

---

## 10. Changes since Milestone 3

At Milestone 3, Hayyak was a **clickable single-file prototype** ([`index.html`](index.html), [demo video](liwa-demo.mov)). Since then we built the real product:

- ✅ **Real app:** a Next.js PWA in [`pwa/`](pwa/), installable and offline-ready, Arabic + English
- ✅ **Real database:** Supabase with sign-in, Row Level Security and prices set by the database
- ✅ **Real farmer channel:** a Telegram bot with **AI listing from photos and Arabic/English voice notes** (Gemini + ElevenLabs) and a read-back before publishing
- ✅ **Live catalogue:** products listed in Telegram appear in the visitor app
- ✅ **Order alerts** to farmers with Confirm / Can't fulfil, and a "what to bring" list
- ✅ **Pickup hub dashboard** with QR scanning, payment and no double collection
- ✅ **Festival map** with GPS, walking routes, ETA, 3D view and AR arrow, working offline
- ✅ **Abdullah**, an Emirati AI guide with voice, on every visitor screen
- ✅ **Hayyak Talent:** book a translator or photographer, with a provider inbox
- ✅ Farmer screens removed from the visitor app: **farmers use Telegram only**

---

## 11. Run it locally

```bash
cd pwa
npm install
cp .env.example .env.local   # fill in the values (names listed in .env.example)
npm run dev                  # http://localhost:3000
```

You need Node.js 20.9 or newer and a Supabase project with the migrations in [`pwa/supabase/migrations`](pwa/supabase/migrations) applied. For the Telegram bot, the hub and deployment, see [`pwa/README.md`](pwa/README.md).

---

## 12. Repository map

```
/
├── README.md            ← you are here
├── docs/                ← architecture diagrams + full ARCHITECTURE.md
├── FEATURES.md          ← full product spec and roadmap ideas
├── index.html           ← Milestone 3 clickable prototype
├── liwa-demo.mov        ← prototype demo video
└── pwa/                 ← the Hayyak app (Next.js)
    ├── app/             ← pages + API routes (/api/telegram, /api/guide, …)
    ├── components/      ← screens and UI
    ├── lib/             ← business logic (bot, catalogue, map, guide, talent)
    ├── public/          ← service worker, icons, Abdullah art and voice clips
    └── supabase/        ← database migrations and seed data
```

---

## 13. Roadmap

- **NFC treasure hunt:** tap tags at farms and heritage spots, collect points, win rewards at the hub
- **Farm Trails:** book farm visits, controlled by the farmer in Telegram
- **Real payments** and automatic farmer payouts
- Bulk prices and the Camp Box in database totals
- Reorder after the festival; seasonal alerts (Ramadan, Eid, Liwa Dates Festival); delivery to cities
- Talent providers sign up through the bot

---

## 14. AI tools used

| Tool | How Hayyak uses it |
|---|---|
| **Google Gemini** | Reads farmers' photos and voice-note transcripts to draft bilingual listings; generates Abdullah's answers |
| **ElevenLabs** | Turns farmers' voice notes into text; gives Abdullah his Emirati voice |
| **Claude** | Helped the team write and review code and documentation |

Farmers review and approve every AI-drafted listing before it is published.
