import { supabaseServer } from "@/lib/supabase/server";

/**
 * Text-to-speech for the map guide's custom lines (e.g. "Let's go to the Grand Stand…").
 * Server-only: ELEVENLABS_API_KEY never reaches the browser. Signed-in visitors only (also enforced by proxy.ts).
 * Lightly rate-limited and cached in memory per server instance; the client falls back to
 * pre-recorded clips or the phone's own voice on any error.
 */

// Khalifa Emirati (Arabic + English, Gulf accent), from the ElevenLabs voice library.
const DEFAULT_VOICE = "pu898dCezKb5nwKM5RJV";
const MAX_CHARS = 200;
const PER_USER_PER_MIN = 8;
const GLOBAL_PER_MIN = 40;
const CACHE_MAX = 60;

const hits = new Map<string, number[]>();
const cache = new Map<string, ArrayBuffer>();

function limited(key: string, max: number, now: number) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

const audio = (buf: ArrayBuffer) =>
  new Response(buf, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" } });

export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return new Response("TTS not configured", { status: 503, headers: { "X-TTS-Error": "no-api-key" } });

  const body = (await req.json().catch(() => null)) as { text?: unknown; lang?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const lang = body?.lang === "ar" ? "ar" : "en";
  if (!text || text.length > MAX_CHARS) return new Response("Bad text", { status: 400 });

  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub;
  if (!user) return new Response("Sign in first", { status: 401 });

  const cacheKey = `${lang}:${text}`;
  const hit = cache.get(cacheKey);
  if (hit) return audio(hit);

  const now = Date.now();
  if (limited(`u:${user}`, PER_USER_PER_MIN, now) || limited("all", GLOBAL_PER_MIN, now))
    return new Response("Too many requests", { status: 429, headers: { "Retry-After": "60" } });

  const voice = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE;
  try {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text,
        // Same model as the recorded clips, so live lines sound the same as the rest.
        model_id: process.env.ELEVENLABS_TTS_MODEL || "eleven_multilingual_v2",
        language_code: lang,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      // ElevenLabs puts a machine-readable reason in detail.status (e.g. a free-plan restriction); safe to expose.
      const reason = /"status"\s*:\s*"([\w-]+)"/.exec(detail)?.[1] ?? "unknown";
      console.error("tts", res.status, detail);
      return new Response("TTS failed", { status: 502, headers: { "X-TTS-Error": `elevenlabs-${res.status}-${reason}` } });
    }
    const buf = await res.arrayBuffer();
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
    cache.set(cacheKey, buf);
    return audio(buf);
  } catch (err) {
    console.error("tts", err);
    return new Response("TTS failed", { status: 502 });
  }
}
