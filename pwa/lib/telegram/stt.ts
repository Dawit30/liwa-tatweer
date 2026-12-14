/** Speech-to-text for farmers' voice notes: ElevenLabs Scribe (batch). Server-only. */

export async function transcribe(audio: { bytes: Buffer; mime: string }, lang: "en" | "ar"): Promise<string> {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set");
  const form = new FormData();
  form.set("model_id", process.env.ELEVENLABS_STT_MODEL || "scribe_v3");
  form.set("file", new Blob([new Uint8Array(audio.bytes)], { type: audio.mime }), "voice.ogg");
  form.set("tag_audio_events", "false");
  // A hint only: farm workers may speak another language, so Arabic farmers keep auto-detection.
  if (lang === "en") form.set("language_code", "en");
  const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: { "xi-api-key": key },
    body: form,
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = (await res.json()) as { text?: string };
  return (json.text ?? "").trim();
}
