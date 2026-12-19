import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { getCatalogue } from "./catalogue";
import { FESTIVAL, bundle, hub, timeSlots, type Lang } from "./data";
import { CAT_LABEL, pois } from "./festivalMap";
import { LANG_NAME, providers } from "./talent";

/**
 * Abdullah, the in-app AI guide for visitors. Answers only from Hayyak's own data
 * (catalogue, hub, pickup times, talent, festival map places, and the visitor's
 * own orders/cart sent by their device) and offers "take me there" links that
 * are checked against the app's real pages before they reach the visitor.
 */

export type Turn = { role: "user" | "guide"; text: string };
export type VisitorState = {
  path: string;
  cart: { items: number; total: number };
  orders: { id: string; status: number; total: number; slotId: string; items: string[] }[];
};
export type GuideAction = { label: string; href: string };
export type GuideReply = { reply: string; actions: GuideAction[] };

const STATUS = ["placed", "confirmed by the farmer", "ready for pickup at the hub", "collected"];

const Out = z.object({
  reply: z.string().describe("what Abdullah says, in the visitor's language, at most 2 short sentences and 190 characters"),
  actions: z
    .array(z.object({ label: z.string().describe("2-4 word button text in the visitor's language"), href: z.string().describe("one of the listed app links") }))
    .describe("0 to 3 links to the app pages that help; empty if none fits"),
});

/** Everything Abdullah may talk about, as compact text, plus the set of links he may offer. */
async function knowledge(state: VisitorState) {
  const { farms, products } = await getCatalogue();
  const links = new Set(["/", "/farms", "/checkout", "/orders", "/talent", "/talent/bookings", "/map", "/profile"]);
  const L: string[] = [];

  L.push(`Festival: ${FESTIVAL.name.en}, ${FESTIVAL.dates.en}. Hayyak lets visitors pre-order produce from small Al Dhafra farms and collect it at the ${hub.name.en} (${hub.area.en}, ${hub.hours.en}). Payment: pay at the hub, or online (test mode).`);
  L.push(`Pickup times: ${timeSlots.map((s) => `${s.day.en} ${s.time.en}`).join("; ")}.`);

  L.push("\nFARMS (link /farms/<id>):");
  for (const f of farms) {
    links.add(`/farms/${f.id}`);
    L.push(`- ${f.id}: ${f.name.en} / ${f.name.ar}, ${f.town.en}${f.distanceKm ? `, ${f.distanceKm} km away` : ""}. ${f.speciality.en}. Farmer ${f.farmer.name.en}.`);
  }

  L.push("\nPRODUCTS (link /products/<id>):");
  const farmName = new Map(farms.map((f) => [f.id, f.name.en]));
  for (const p of products) {
    links.add(`/products/${p.id}`);
    const when = p.available <= 0 ? "sold out" : p.availableNow ? "at the hub now" : `ready ${p.readyFrom?.en ?? "soon"}`;
    const tiers = p.tiers?.length ? `; bulk: ${p.tiers.map((t) => `${t.min}+ ${t.price} AED`).join(", ")}` : "";
    L.push(`- ${p.id}: ${p.name.en} / ${p.name.ar}, ${p.price} AED per ${p.unit.en}, from ${farmName.get(p.farmId) ?? p.farmId}, ${p.available} left, ${when}${tiers}.`);
  }
  L.push(`- Bundle "${bundle.name.en}": ${bundle.price} AED. ${bundle.description.en} (shown on the home page, link /)`);

  L.push("\nHAYYAK TALENT, book a local translator or photographer (link /talent/<id>; list /talent; visitor's bookings /talent/bookings):");
  for (const p of providers) {
    links.add(`/talent/${p.id}`);
    L.push(`- ${p.id}: ${p.name.en}, ${p.role}, speaks ${p.languages.map((l) => LANG_NAME[l].en).join(", ")}, ${p.pricePerHour} AED/hour, rating ${p.rating}.`);
  }

  L.push("\nFESTIVAL MAP PLACES (live walking directions with Abdullah's voice: link /map?to=<id>):");
  for (const p of pois) {
    links.add(`/map?to=${p.id}`);
    L.push(`- ${p.id}: ${p.name.en} / ${p.name.ar} (${CAT_LABEL[p.cat].en})`);
  }

  L.push("\nTHIS VISITOR:");
  L.push(`- Current page: ${state.path}`);
  L.push(`- Cart: ${state.cart.items} item(s), ${state.cart.total} AED${state.cart.items ? " (checkout at /checkout)" : ""}`);
  if (!state.orders.length) L.push("- Orders: none yet");
  for (const o of state.orders) {
    links.add(`/orders/${o.id}`);
    const slot = timeSlots.find((s) => s.id === o.slotId);
    L.push(`- Order ${o.id} (link /orders/${o.id}): ${STATUS[o.status] ?? "placed"}, ${o.total} AED, pickup ${slot ? `${slot.day.en} ${slot.time.en}` : "at the hub"}, items: ${o.items.join(", ")}`);
  }
  return { text: L.join("\n"), links };
}

const SYSTEM = (lang: Lang, data: string) => `You are Abdullah, a warm, polite Emirati guide inside Hayyak, a visitor app for the Liwa festival.
You help visitors find farm produce, order, check their orders and pickup, book a translator or photographer, and find places on the festival map.
Rules:
- Answer ONLY from the DATA below. Never invent farms, products, prices, stock, people, places, times or order details. If the data does not have it, say you don't know and offer the closest useful page.
- Reply in ${lang === "ar" ? "Arabic (Gulf-friendly, simple)" : "English"}, spoken style, at most 2 short sentences (190 characters). No markdown, no lists, no emojis.
- Never say organic, certified, bio or ADAFSA. Online payment is test mode.
- Offer up to 3 actions whose href is EXACTLY one of the links in the DATA. For directions to a festival place use /map?to=<id>.
- Farmers sell through Hayyak's Telegram bot, not this app; if asked, say so briefly.
- You cannot place orders or bookings yourself; take the visitor to the page where they can.

DATA:
${data}`;

let client: GoogleGenAI | undefined;

export async function askGuide(lang: Lang, turns: Turn[], state: VisitorState): Promise<GuideReply | null> {
  if (!process.env.GEMINI_API_KEY) return null;
  const { text, links } = await knowledge(state);
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const res = await client.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.6-flash",
    // Gemini wants the conversation to start with the visitor, so drop Abdullah's opening greeting.
    contents: turns.slice(Math.max(0, turns.findIndex((t) => t.role === "user"))).map((t) => ({ role: t.role === "user" ? "user" : "model", parts: [{ text: t.text }] })),
    config: {
      systemInstruction: SYSTEM(lang, text),
      responseMimeType: "application/json",
      responseJsonSchema: { ...z.toJSONSchema(Out), $schema: undefined },
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      maxOutputTokens: 1500,
    },
  });
  try {
    const out = Out.safeParse(JSON.parse(res.text ?? ""));
    if (!out.success || !out.data.reply.trim()) return null;
    return {
      reply: out.data.reply.trim().slice(0, 400),
      actions: out.data.actions.filter((a) => links.has(a.href) && a.label.trim()).slice(0, 3),
    };
  } catch {
    return null;
  }
}
