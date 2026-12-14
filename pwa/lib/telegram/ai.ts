import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

export const UNITS = ["kg", "box", "piece", "bunch", "dozen", "jar", "litre", "tray"] as const;

const Analysis = z.object({
  is_product: z.boolean().describe("false if the photo does not show a farm product a farmer could sell"),
  name: z.string().describe("short English product name, e.g. 'Khalas dates'"),
  name_ar: z.string().describe("the same name in Arabic"),
  description: z.string().describe("1-2 factual sentences in English for shoppers, based only on what is visible or stated"),
  description_ar: z.string().describe("the same description in Arabic"),
  category: z.string().describe("one of the given category slugs, or empty string if none fits"),
  unit: z.enum(UNITS),
  price: z.number().nullable().describe("price in AED per unit if the farmer stated one, else a typical UAE farm-gate price"),
  price_suggested: z.boolean().describe("true if price is your estimate rather than the farmer's"),
  stock: z.number().nullable().describe("quantity available in units, only if the farmer stated it, else null"),
});
export type Analysis = z.infer<typeof Analysis>;

const SYSTEM = `You turn a UAE farmer's product photo into a marketplace listing draft for LIWA, a farm-to-visitor app.
Rules:
- Describe only what is visible or what the farmer wrote. Do not invent origin, variety, awards or health claims.
- Never use the words organic, certified, certification, bio, ADAFSA, or any claim of certification, in any language.
- Keep names short and plain. Prices are in AED.`;

let client: Anthropic | undefined;

export async function analyzeProduct(image: { bytes: Buffer; mime: string }, caption: string | undefined, categories: string[]) {
  client ??= new Anthropic();
  const res = await client.beta.messages.parse({
    model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
    max_tokens: 4000,
    system: SYSTEM,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(Analysis) },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: image.mime as "image/jpeg", data: image.bytes.toString("base64") } },
          {
            type: "text",
            text: `Category slugs: ${categories.join(", ") || "(none)"}\nFarmer's note: ${caption?.trim() || "(none)"}`,
          },
        ],
      },
    ],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) return null;
  return res.parsed_output;
}

const Voice = z.object({
  intent: z.enum(["new_listing", "stock_update", "unclear"]),
  listing: z
    .object({
      name: z.string().describe("short English product name"),
      name_ar: z.string().describe("the same name in Arabic"),
      description: z.string().describe("1-2 factual sentences in English, only from what the farmer said"),
      description_ar: z.string().describe("the same description in Arabic"),
      category: z.string().describe("one of the given category slugs, or empty string"),
      unit: z.enum(UNITS),
      price: z.number().nullable().describe("AED per unit, only if the farmer clearly said it, else null"),
      stock: z.number().nullable().describe("units available, only if the farmer clearly said it, else null"),
    })
    .nullable()
    .describe("filled only for new_listing"),
  stock: z
    .object({
      product: z.string().describe("exact name from the farmer's product list, or empty string if none clearly matches"),
      action: z.enum(["add", "set", "sold_out", "available"]).describe("add: more units; set: now has exactly N; sold_out; available: back on sale"),
      quantity: z.number().nullable().describe("units for add or set, only if clearly said, else null"),
    })
    .nullable()
    .describe("filled only for stock_update"),
  question: z.string().describe("if anything needed is missing or unclear, one short question to ask the farmer in their language; else empty"),
});
export type VoiceParse = z.infer<typeof Voice>;

const VOICE_SYSTEM = `You read the transcript of a UAE farmer's voice note to LIWA, a farm-to-visitor marketplace, and decide what they want.
- new_listing: they describe a product to sell. stock_update: they change how much of an existing product they have ("I have another 10 kg", "dates are sold out", "honey is available again"). unclear: anything else.
- Never guess a number, name or unit. If one is unclear, leave it null and ask about it in "question".
- Never use the words organic, certified, certification, bio or ADAFSA, in any language.
- Speech-to-text can mishear Gulf Arabic; prefer the farmer's product list when a name sounds close.`;

/** Turns a voice-note transcript into a listing draft or a stock change. Every result is read back before anything changes. */
export async function parseVoice(transcript: string, products: string[], categories: string[], lang: "en" | "ar") {
  client ??= new Anthropic();
  const res = await client.beta.messages.parse({
    model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
    max_tokens: 4000,
    system: VOICE_SYSTEM,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(Voice) },
    messages: [
      {
        role: "user",
        content: `Farmer's language: ${lang === "ar" ? "Arabic" : "English"}
Farmer's products: ${products.join(", ") || "(none yet)"}
Category slugs: ${categories.join(", ") || "(none)"}
Transcript:
<transcript>${transcript}</transcript>`,
      },
    ],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) return null;
  return res.parsed_output;
}

/** Belt and braces for the PRD rule: no organic / certification claims ever reach a listing. */
const BANNED = /organic|certif|\bbio\b|adafsa|عضوي|معتمد|شهاد|أدافسا|ادافسا/i;
export function scrub(text: string) {
  return text
    .split(/(?<=[.!?؟])\s+/)
    .filter((s) => !BANNED.test(s))
    .join(" ")
    .trim();
}

const BANNED_WORD = /\S*(organic|certif|adafsa|عضوي|معتمد|شهاد|أدافسا|ادافسا)\S*|\bbio\b/gi;
export const scrubName = (name: string) => name.replace(BANNED_WORD, "").replace(/\s{2,}/g, " ").trim();
