/**
 * Pre-recorded guide lines (ElevenLabs, voice "Khalifa Emirati", eleven_multilingual_v2),
 * served from public/audio/{en,ar}/ and precached by the service worker for offline use.
 * A line without a clip here is spoken by /api/tts or, failing that, the phone's own voice.
 */
export type GuideLang = "en" | "ar";

const TURNS = [30, 40, 50, 60].flatMap((n) => [`soon-left-${n}`, `soon-right-${n}`]);
const BASE = ["welcome", "home", "hello", "intro", "now-left", "now-right", "off-route", "arrived", ...TURNS];

export const GUIDE_CLIPS: Record<GuideLang, readonly string[]> = { en: BASE, ar: BASE };

export const hasClip = (lang: GuideLang, clip: string) => GUIDE_CLIPS[lang].includes(clip);
export const clipUrl = (lang: GuideLang, clip: string) => `/audio/${lang}/${clip}.mp3`;
export const ALL_CLIP_URLS = (Object.keys(GUIDE_CLIPS) as GuideLang[]).flatMap((l) => GUIDE_CLIPS[l].map((c) => clipUrl(l, c)));

/** The "turn in N metres" clip for a distance, if one was recorded (30–60 m, in steps of 10). */
export const soonClip = (dir: "left" | "right", metres: number) => `soon-${dir}-${metres}`;
