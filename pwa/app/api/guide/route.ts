import { z } from "zod";
import { askGuide } from "@/lib/guideAI";
import { supabaseServer } from "@/lib/supabase/server";

/**
 * Abdullah's brain: POST { lang, turns, state } -> { reply, actions }.
 * Signed-in visitors only (also enforced by proxy.ts). GEMINI_API_KEY stays on the server.
 * Errors return 503/429 and the app answers with offline shortcuts instead.
 */

const PER_USER_PER_MIN = 10;
const GLOBAL_PER_MIN = 60;
const hits = new Map<string, number[]>();

function limited(key: string, max: number, now: number) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  const over = recent.length >= max;
  if (!over) recent.push(now);
  hits.set(key, recent);
  return over;
}

const Body = z.object({
  lang: z.enum(["en", "ar"]),
  turns: z
    .array(z.object({ role: z.enum(["user", "guide"]), text: z.string().trim().min(1).max(500) }))
    .min(1)
    .max(12),
  state: z.object({
    path: z.string().max(200),
    cart: z.object({ items: z.number().int().min(0).max(999), total: z.number().min(0).max(1e6) }),
    orders: z
      .array(
        z.object({
          id: z.string().max(40),
          status: z.number().int().min(0).max(3),
          total: z.number().min(0).max(1e6),
          slotId: z.string().max(40),
          items: z.array(z.string().max(80)).max(20),
        }),
      )
      .max(10),
  }),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.turns.at(-1)?.role !== "user") return Response.json({ error: "bad-request" }, { status: 400 });

  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub;
  if (!user) return Response.json({ error: "sign-in" }, { status: 401 });

  const now = Date.now();
  if (limited(`u:${user}`, PER_USER_PER_MIN, now) || limited("all", GLOBAL_PER_MIN, now))
    return Response.json({ error: "busy" }, { status: 429, headers: { "Retry-After": "60" } });

  const { lang, turns, state } = parsed.data;
  try {
    const out = await askGuide(lang, turns, state);
    if (!out) return Response.json({ error: "unavailable" }, { status: 503 });
    return Response.json(out, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("guide", err);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
