# Hayyak: Complete Feature List
Farm-to-camper platform for Liwa International Festival (11 Dec 2026 – 2 Jan 2027), Al Dhafra, Abu Dhabi.
Tagline: "Discover locally. Order directly. Collect conveniently. Stay connected."
Pitch: "The farmer never travels, never types, and is never forgotten."

Priority tags: [MVP] must work · [WOW] demo differentiator · [ROADMAP] later / slides only · [DECIDE] team decision pending

---------------------------------------------------------------------

## 0. System overview
Three parts working as one system:
1. Visitor app: mobile-first PWA (no install from an app store), Arabic + English
2. Farmer assistant: AI chat in a Telegram bot
3. Pickup hub: shared collection point near the camps, with a staff dashboard

---------------------------------------------------------------------

## 1. Visitor app

### 1.1 Home [MVP]
- Logo, EN / ع language toggle, cart icon with item-count badge
- Hero: "Fresh from Al Dhafra's farms to your camp"; buttons "Explore local farms" and "See what's available"
- Festival dates strip (11 Dec – 2 Jan) + "Pickup hub open daily"
- "How Hayyak works": Pre-order → Pick up at the hub → Stay connected
- Featured farms carousel (each card shows distance from Liwa)
- Popular products grid
- Tagline footer

### 1.2 Explore farms [MVP]
- Search by farm name or product
- Filters: location/town, distance from Liwa, category (dates, honey, vegetables, crafts, pantry), "available now"
- Farm cards: photo, name, town, distance ("84 km from Liwa"), known for, availability chip, trust chip
- Empty state: "No farms match your filters"

### 1.3 Farm profile [MVP]
- Cover photo, farm name (EN + AR), town, distance from Liwa
- Trust signals: "Visited by our team", "Harvest date shown" (see section 7 for rules)
- "Meet the farmer": name, short story, generation/experience
- "Known for" tags
- Products grid (every product clickable)
- Follow / Following toggle (saved to the user)
- Share button (Web Share API, copy-link fallback)
- Permanent storefront URL (/farms/[id]) that works after the festival
- Taste Stories section: visitor video reviews (see 6.2) [WOW]
- 360° farm tour from a phone panorama [ROADMAP, backup WOW]

### 1.4 Product detail [MVP]
- Photo(s), bilingual name (e.g. Khalas dates / تمر خلاص)
- Price per unit in AED, unit (kg / box / jar / bottle / piece / bunch)
- Available quantity (live), max per order
- Freshness info: harvest date and/or pack date
- Bulk pricing tiers; active tier highlights as quantity changes (e.g. 1–4 kg AED 40, 5 kg+ AED 36, 10 kg+ AED 34)
- Farm mini-card (links to farm profile)
- Quantity stepper, "Add to order · AED total"
- Bundle suggestion card ("Camp Box for Six")

### 1.5 Cart and bundles [MVP]
- Items from multiple farms, grouped by farm, with a subtotal per farm and an overall total
- Change quantity, remove items
- Bulk quantities
- Configurable bundles, e.g. "Camp Box for Six" (dates, honey, greens, herbs from 3 farms)
- Orders split internally per farm, so each farmer only sees their own items
- Empty-cart state with "Browse farms"
- Gift box option: send dates/honey to someone else [ROADMAP]

### 1.6 Checkout [MVP]
- Name, mobile number (validated, UAE format)
- Pickup hub card (name, location, map snippet), free pickup
- Pickup time slots (e.g. Today 4–6 pm, Today 6–8 pm, Tomorrow 10 am–12 pm, Tomorrow 4–6 pm)
- Payment choice (see section 5)
- Order summary + "Place order · AED total"
- Small deposit for perishable or bulk orders to reduce no-shows [DECIDE]

### 1.7 Order confirmation [MVP]
- Unique order ID (e.g. LW-1412-0381)
- QR pickup code (encodes a secure order reference only, no personal data)
- Pickup hub, time slot, total, payment status chip
- "Add to calendar", "Open in Maps"
- Order is retrievable later

### 1.8 Order tracking [MVP]
- Timeline: Placed → Confirmed by farmer → Preparing → Ready for pickup → Collected (+ Cancelled)
- Farmer info, hub info, payment status, QR code
- Pickup reminders [ROADMAP]
- Digital receipt by SMS or email [ROADMAP]

### 1.9 My orders [MVP]
- List of past orders with status; each opens its tracking page
- Empty state

### 1.10 Accounts [MVP]
- Sign-up / sign-in (e.g. phone or email via Supabase Auth)
- Roles: visitor, farmer (owner), farm worker, hub staff, admin
- Visitor profile: name, phone, preferred language, followed farms, orders, points balance

---------------------------------------------------------------------

## 2. Farmer AI assistant (Telegram bot, no new app)

### 2.1 Onboarding [MVP]
- Only: name, phone, farm/producer name, general location, first products
- Done with the team's help on the field trip

### 2.2 Voice-first listing [MVP]
- Farmer sends a voice note + product photos
- Languages: Arabic (incl. Gulf dialect where supported) and English first; Hindi, Urdu and others for farm workers
- Pipeline: voice note → speech-to-text → AI extracts structured data (product, quantity, unit, price) → bilingual listing (AR + EN) → read-back → confirm → publish
- Stored as structured JSON; unpublished while confirmed_by_farmer = false

### 2.3 Snap to Sell [WOW]
- Farmer sends ONE photo; vision AI identifies the product, estimates quantity (e.g. "about 3 boxes of Khalas dates"), notes visible quality (size, colour, damaged pieces) and drafts the listing
- AI asks only for what's missing ("What's your price?")
- Always shown as a suggestion the farmer confirms or edits, never an automatic fact
- No "market price" suggestions unless real price data exists

### 2.4 Mandatory read-back confirmation [MVP, critical rule]
- The assistant repeats the listing in the farmer's language: "20 kg Khalas dates at AED 40 per kg. Is this correct?"
- Quick replies: Yes, publish / Change price / Change quantity / Cancel
- If the AI is unsure about a number, name or unit, it asks instead of guessing
- A listing is NEVER published without explicit confirmation

### 2.5 Stock updates by voice [MVP]
- "I have another 10 kg", "Dates are sold out", "Honey available tomorrow"
- Updated after confirmation

### 2.6 Owner and worker roles [DECIDE]
- A farm worker can update stock and photos in their own language
- The owner approves prices and new listings (notified in Arabic)

### 2.7 Order notifications [MVP]
- In Arabic (or the farmer's language): number of new orders, total quantity to prepare, amount, payment status (paid online / to pay at hub), drop-off deadline at the hub
- Consolidated "what to bring" summary → harvest-to-order, less waste
- Farmer replies Confirm / Can't fulfil; buyers are notified either way (refunds for online payments if cancelled)

### 2.8 Visitor feedback to the farmer [WOW]
- Visitor Taste Story videos are delivered to the farmer with AI subtitles in Arabic (or the farmer's language)

### 2.9 Later [ROADMAP]
- Two-way auto-translated chat between farmer and visitor
- AI summary of reviews for the farmer ("What visitors say")

---------------------------------------------------------------------

## 3. Pickup hub and fulfilment

### 3.1 Hub model [MVP]
- One participating farmer or local partner acts as the shared hub for 2–3 distant farms
- Farmers drop off pre-ordered stock (or send it with the hub), instead of staffing a stall
- Pickup point near the camping areas
- Storage: insulated crates / cool boxes in the MVP

### 3.2 Hub staff dashboard (tablet) [MVP]
- Today's orders, grouped by farm
- Quantities to receive from each farm
- Status chips: PENDING, CONFIRMED, PREPARING, READY_FOR_PICKUP, COLLECTED, CANCELLED
- Payment status per order
- Search by order ID or phone number

### 3.3 QR pickup [MVP]
- Scan the visitor's QR → shows order contents and payment due
- Take payment at the hub: Card / NFC tap / Cash
- "Mark as collected"
- Prevents double collection (warning if already collected)

### 3.4 Daily summary per farm [MVP]
- Items sold, amount owed to each farm, marked "manual payout"

### 3.5 Later [ROADMAP]
- Shared collection run picking up from several distant farms
- Smart refrigerated station (vending-style, cashless): the vision, not the MVP
- Hub staffed by local young people
- Freshness photo check at handover (AI flags visible damage)
- Delivery to camps

---------------------------------------------------------------------

## 4. Living Label: AR farmer on the pack [WOW]
- Every pack carries a Hayyak QR label
- Visitor scans it at camp → camera opens in the browser (WebAR, no app install)
- A small AR scene appears on the box: 3D palm-farm diorama or a stylised farmer character
- Plays the farmer's REAL recorded voice note (with consent), with live subtitles in the visitor's language
- Shows farm name, distance from Liwa, harvest date
- Buttons: "Follow this farm", "Reorder after Liwa", "Share your taste" (opens Taste Stories)
- Tech options: MindAR.js image tracking on the label, or Google model-viewer
- Keep 3D assets small for weak desert signal
- Rule: never generate a realistic fake of a real person; use their real voice/video or a clearly cartoon character

---------------------------------------------------------------------

## 5. Payments [MVP]
- Pay online: payment link / test gateway, clearly labelled "Test mode"
- Pay at the hub: card, NFC tap (Apple Pay / Google Pay), cash
- Farmers need no card terminal
- Payment status stored on every order
- Payout to farmers recorded manually with a daily per-farm summary (no claim of automated payouts)
- [ROADMAP] integrated payments and automated payouts
- [DECIDE] deposit for perishable/bulk orders

---------------------------------------------------------------------

## 6. Engagement and after the festival

### 6.1 Stay connected
- Permanent farm storefronts + order history [MVP]
- Follow a farm [MVP: simple version]
- One-tap reorder of past orders [ROADMAP]
- Seasonal alerts and discounts: Ramadan dates, Eid gift boxes, July rutab season / Liwa Dates Festival, next December's festival [ROADMAP]
- Courier delivery to the cities for post-festival orders [ROADMAP]
- Online gift boxes for loved ones [ROADMAP]
- Share farm pages [MVP]

### 6.2 Taste Stories: visitor video reviews + points [WOW]
- Unlocked from the order QR / Living Label → verified buyers only
- Visitor records or uploads a 10–15 second video of trying the product, with a star rating
- Lower-effort options: photo + rating, or voice note
- Video appears on the farm profile with a "Verified buyer · Rewarded review" label
- AI subtitles the video into the farmer's language
- Points: e.g. video 5–10 pts, voice 3 pts, photo + rating 2 pts; 30 pts = AED 15 credit on the next Hayyak order
- Rules:
  - Explicit consent checkbox before publishing; visitor can delete anytime
  - "Product only" (hands + food, no face) option; reminder not to film other people; face-blur option [ROADMAP]
  - Points reward the review, NOT a good rating; honest negative reviews earn the same points
  - Farmers can reply but cannot delete honest reviews; only abusive/off-topic content removed
  - One rewarded review per order; points activate after approval
  - AI moderation before publishing (manual approval is fine for the demo)
  - Record now, upload later (weak signal); compressed video
- MVP: record/upload + consent + farm-profile display + points counter; redemption shown as mock-up

---------------------------------------------------------------------

## 7. Trust and content rules [MVP, apply everywhere]
- Never show "organic", "certified" or "ADAFSA verified" unless actually verified / agreed by ADAFSA
- Allowed trust signals: "Visited by our team", "Licensed" (only if a licence is shown), "Packed by certified facility" (only if true), harvest/pack date, real photos, ratings after pickup
- Provider readiness checklist toward ADAFSA standards [ROADMAP]
- Demo data clearly labelled "Sample data"; never present targets as results
- Don't invent partners, endorsements, statistics or farmers

---------------------------------------------------------------------

## 8. Language, design and PWA [MVP]
- Arabic (RTL) and English (LTR), clear language switch; Arabic-first on the farmer side
- AED currency, km distances
- Mobile-first (390 px); works on tablet and desktop
- Visual identity: off-white, desert sand, warm beige, date-palm green (primary), deep olive, terracotta (actions); serif headings; rounded cards; subtle palm-frond / Sadu texture; no neon gradients, glassmorphism or clutter
- PWA: manifest, icons, service worker (offline app shell), installable on phones
- Built for weak connections: low data, loading / empty / error states
- Accessibility basics: readable sizes, labelled buttons

---------------------------------------------------------------------

## 9. Extra categories [ROADMAP]
- Camping supplies from local sources: palm firewood, charcoal, ice
- Farm experiences: palm farm or camel farm visits, also as gift vouchers
- Souvenirs: QR story card on each pack, palm crafts, Sadu
- Snapchat-style "Hayyak Lens" mascot unlocked by a Snapcode (marketing/discovery stretch goal)

---------------------------------------------------------------------

## 10. Operations and business [DECIDE]
- Pickup time windows + reminders
- Backup supply when a farmer can't fulfil
- Discovery: QR posters at festival entrances and camps, Liwa Sports Club channels, ADAFSA market, social media
- Cold start: sign up farms before promoting to visitors
- Business model: 5–10% commission per order; sponsored hubs later; rewards funded from commission or opt-in farmer marketing
- Packaging/quality partner (e.g. a food-safety-certified local date packer)
- Food safety: start with farm produce and packaged goods; home-made food needs a licence; check ADAFSA rules

---------------------------------------------------------------------

## 11. Community and cultural value (built into existing features, no new screens)
- Farmer story on every farm profile and Living Label
- Local date varieties named in Arabic and English
- Arabic-first, voice-first assistant; multilingual for farm workers
- Distant producers reach the festival ("distance no longer decides who benefits")
- Home producers / productive families as sellers (claim only if pilot includes them)
- Local youth running the hub [ROADMAP]
- Gift boxes tied to Emirati hospitality, Ramadan and Eid [ROADMAP]

---------------------------------------------------------------------

## 12. Privacy and security [MVP]
- Consent for any farmer voice/video and any visitor video
- QR codes carry a secure reference only, never personal data
- Secrets/API keys server-side only
- Role-based access (Supabase Row Level Security): farmers see only their orders; hub staff see hub orders; visitors see only their own
- Anonymise real names/phones before the open-source submission

---------------------------------------------------------------------

## 13. Demo flow (3 minutes)
1. Farmer snaps a photo → AI drafts the listing → read-back → farmer confirms → listing live
2. Visitor browses, pre-orders, gets a QR code
3. Hub staff scan the QR, take payment, mark collected
4. At camp, visitor scans the Living Label → farmer appears and speaks with subtitles
5. Visitor records a Taste Story → earns points → appears on the farm profile; farmer sees it subtitled in Arabic
6. Next year's visitor sees real reactions and orders with confidence

## 14. Success metrics (measure, don't invent)
- Producers onboarded and their distance from Liwa
- Products listed, pre-orders, completed pickups, value sold
- Follows, Taste Stories recorded, repeat orders
- Partnership proof (letter/email/photos from a local Al Dhafra entity)
