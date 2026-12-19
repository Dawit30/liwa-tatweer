# Hayyak: clickable prototype

**Discover locally. Order directly. Collect conveniently. Stay connected.**

Hayyak is a farm-to-camper marketplace for Liwa International Festival (11 Dec – 2 Jan) in Al Dhafra, Abu Dhabi. Small farms and home producers across Al Dhafra sell to festival visitors and campers without travelling to the festival or running a stall. Visitors pre-order online and collect at a shared pickup hub near the camps. Farmers list products by chatting with an AI assistant in a Telegram bot.

Tatweer Hackathon, Edition 2 (Al Dhafra) · Track 2: Community

**[Open the live prototype](https://dawit30.github.io/liwa-tatweer/)** · **[Watch the demo video](liwa-demo.mov)**

---

## The app (Next.js PWA)

The installable Hayyak app lives in [`pwa/`](pwa/): a Next.js + TypeScript Progressive Web App built from this prototype. See [`pwa/README.md`](pwa/README.md) to run it locally, deploy it to Vercel (set the project's **Root Directory** to `pwa`) and install it on a phone.

---

## What's in this repository

| File | What it is |
|---|---|
| `index.html` | The clickable prototype: one self-contained file that opens in any browser |
| `liwa-demo.mov` | Demo video walking through the prototype |
| `README.md` | This description |

## How to use the prototype

Open the [live prototype](https://dawit30.github.io/liwa-tatweer/), or download `index.html` and open it in a browser. It's designed for a phone screen and is shown inside a phone frame.

- Tap through the visitor flow, starting at **Explore local farms** on Home.
- Use the tabs **1–6** above the phone to jump to any screen.

## The six screens

| # | Screen | What it shows |
|---|---|---|
| 1 | **Home** | Headline, "How Hayyak works" in three steps (Pre-order → Pick up at the hub → Stay connected), festival dates, featured farms with their distance from Liwa, and an EN / ع language toggle |
| 2 | **Farm Profile** | Nakhla Farm in Madinat Zayed (84 km from Liwa), the farmer's story, what the farm is known for, trust signals ("Visited by our team", "Harvest date shown"), Follow and Share buttons, and four products |
| 3 | **Product Detail** | Khalas dates / تمر خلاص at AED 40 per kg: 20 kg available, harvest date, bulk prices (5 kg+ at AED 36, 10 kg+ at AED 34), a quantity stepper, and a "Camp Box for Six" bundle |
| 4 | **Checkout** | Order summary grouped by farm, name and phone, the Hayyak Pickup Hub near the camping area, pickup time slots, and payment: online (test mode) or at the hub by card, NFC tap or cash |
| 5 | **Order Confirmed** | QR pickup code, order ID LW-2412-0381, pickup time, payment status, and a tracker: Placed → Confirmed by farmer → Ready for pickup → Collected |
| 6 | **Farmer Assistant** | A chat in which a farmer sends an Arabic voice note and photos. The AI reads the listing back in Arabic and English for confirmation, publishes it in both languages, then sends an Arabic order summary with what to bring to the hub. |

## Interactive parts

- The quantity stepper updates the price and highlights the bulk tier that applies.
- "Add box" puts the Camp Box for Six in the order.
- Checkout totals update with your choices. The pickup slot and payment method you choose appear on the confirmation screen.
- In the Farmer Assistant, tap **نعم، انشر / Yes, publish** to see the listing go live and an order notification arrive. Then tap **Confirm** or **Can't fulfil**.

## Design

- Mobile first, with a warm palette drawn from Liwa Oasis: off-white, desert sand, date-palm green, deep olive and terracotta
- Arabic text displayed right to left
- System fonts only and illustrations drawn in code, with no external images or libraries

## Note on data

All farms, people, prices and quantities are **sample data**. Farm names are fictional; real Al Dhafra towns are used only as locations. The prototype makes no organic, certified or official claims about any product. Online payment is shown in test mode only.
