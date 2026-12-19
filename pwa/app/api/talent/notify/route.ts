import { supabaseServer } from "@/lib/supabase/server";
import { esc, send } from "@/lib/telegram/api";
import { getProvider, placeName } from "@/lib/talent";

/**
 * LIWA Talent demo alert. Sends a new booking request to one demo Telegram chat
 * (TALENT_NOTIFY_CHAT_ID) through the existing bot, as a plain message with no
 * buttons, so the bot's own handlers are untouched. Does nothing if the chat id
 * or bot token is not set.
 */
export async function POST(req: Request) {
  const chat = Number(process.env.TALENT_NOTIFY_CHAT_ID);
  if (!chat || !process.env.TELEGRAM_BOT_TOKEN) return new Response(null, { status: 204 });

  // Signed-in visitors only (the proxy also guards this path).
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return new Response("Unauthorized", { status: 401 });

  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const p = typeof b.providerId === "string" ? getProvider(b.providerId) : undefined;
  const str = (v: unknown, max = 40) => (typeof v === "string" ? v.slice(0, max) : "");
  const id = str(b.id, 20);
  if (!p || !/^TL-\d{4}-\d{4}$/.test(id)) return new Response("Bad booking", { status: 400 });

  const hours = Math.min(12, Math.max(1, Number(b.hours) || 1));
  const note = str(b.note, 300);
  const text = [
    `🌴 <b>LIWA Talent · new booking request</b> (demo)`,
    ``,
    `<b>${esc(p.name.en)}</b> · ${p.role === "translator" ? "Translator" : "Photographer"}`,
    `📅 ${esc(str(b.day, 10))} at ${esc(str(b.time, 5))} · ${hours} h`,
    `📍 ${esc(placeName(str(b.meetAt)).en)}`,
    `💵 AED ${p.pricePerHour * hours} · pay in person (test mode)`,
    ...(note ? [`📝 ${esc(note)}`] : []),
    ``,
    `Ref <code>${esc(id)}</code>`,
  ].join("\n");

  try {
    await send(chat, text);
    return new Response(null, { status: 202 });
  } catch (err) {
    console.error("talent alert", id, err);
    return new Response(null, { status: 502 });
  }
}
