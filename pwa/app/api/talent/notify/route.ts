import { supabaseServer } from "@/lib/supabase/server";
import { esc, send } from "@/lib/telegram/api";
import { getProvider, placeName } from "@/lib/talent";
import { westDigits } from "@/lib/i18n";
import { inboxUrl, talentDbReady, talentTable } from "@/lib/talentServer";

/**
 * Hayyak Talent: a visitor sent a booking request.
 * 1. Saves it to talent_bookings (when SUPABASE_SECRET_KEY is set), so the
 *    provider sees it in their inbox link and the visitor sees their answer.
 * 2. Sends a plain Telegram message (no buttons, the bot's handlers are
 *    untouched) with that inbox link to TALENT_NOTIFY_CHAT_ID, when set.
 * Either step is skipped if its settings are missing.
 */
/** Same rule as checkout (lib/store.tsx isUaeMobile), which is a client module. */
const isUaeMobile = (s: string) => /^(?:\+971|00971|971|0)?5[024568]\d{7}$/.test(westDigits(s).replace(/[\s\-()]/g, ""));

export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const str = (v: unknown, max = 40) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const p = getProvider(str(b.providerId));
  const id = str(b.id, 20);
  const day = str(b.day, 10);
  const time = str(b.time, 5);
  const meetAt = str(b.meetAt);
  const name = str(b.name, 80);
  const phone = str(b.phone, 30);
  const note = str(b.note, 300);
  const hours = Math.min(12, Math.max(1, Math.round(Number(b.hours)) || 1));
  if (!p || !/^TL-\d{4}-\d{4}$/.test(id) || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time) || !p.meetAt.includes(meetAt))
    return new Response("Bad booking", { status: 400 });
  if (name.length < 2 || !isUaeMobile(phone)) return new Response("Bad contact", { status: 400 });

  const total = p.pricePerHour * hours;
  let saved = false;
  if (talentDbReady()) {
    const { error } = await talentTable().insert({
      id,
      user_id: userId,
      provider_id: p.id,
      day,
      start_time: time,
      hours,
      meet_at: meetAt,
      visitor_name: name,
      visitor_phone: phone,
      note,
      total,
    } as never);
    if (error) console.error("talent booking", id, error.message);
    saved = !error;
  }

  const chat = Number(process.env.TALENT_NOTIFY_CHAT_ID);
  if (chat && process.env.TELEGRAM_BOT_TOKEN) {
    const text = [
      `🌴 <b>Hayyak Talent · new booking request</b>`,
      ``,
      `<b>${esc(p.name.en)}</b> · ${p.role === "translator" ? "Translator" : "Photographer"}`,
      `📅 ${esc(day)} at ${esc(time)} · ${hours} h`,
      `📍 ${esc(placeName(meetAt).en)}`,
      `💵 AED ${total} · pay in person (test mode)`,
      ...(note ? [`📝 ${esc(note)}`] : []),
      ``,
      `Ref <code>${esc(id)}</code>`,
      ...(saved ? [``, `Accept or decline: ${esc(inboxUrl(new URL(req.url).origin, p.id))}`] : []),
    ].join("\n");
    await send(chat, text).catch((err) => console.error("talent alert", id, err));
  }

  return Response.json({ saved }, { status: saved ? 201 : 202 });
}
