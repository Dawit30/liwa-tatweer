"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clipUrl, hasClip, type GuideLang } from "@/lib/guideAudio";

type Line = { text: string; clip?: string; server?: boolean };
type SayOpts = {
  /** Drop whatever is still playing or queued. */
  interrupt?: boolean;
  /** Pre-recorded clip name (lib/guideAudio.ts). */
  clip?: string;
  /** Custom text: try ElevenLabs via /api/tts first. */
  server?: boolean;
};

/**
 * The guide's voice, in this order for each line:
 *  1. ElevenLabs: /api/tts for custom text (when `server`), else a pre-recorded clip (works offline).
 *  2. The browser's speechSynthesis in the app language, male voices only, for any line without audio or if playback fails.
 *  3. Captions only, with the mouth still moving, where the phone has no voice for the language.
 * While ElevenLabs audio plays, the mouth follows the audio's loudness (Web Audio analyser),
 * written to the `--mouth` CSS variable on the face element passed as `faceRef`.
 */
/**
 * The Web Speech API doesn't expose a voice's gender, so match known male voice names
 * (iOS/macOS, Android/Chrome, Windows). Unknown voices are treated as not male.
 */
const MALE_NAMES =
  /\b(male|man|daniel|fred|alex|aaron|arthur|gordon|oliver|rishi|tom|lee|reed|ralph|albert|bruce|junior|eddy|grandpa|rocko|david|mark|guy|ryan|thomas|george|james|william|christopher|eric|roger|steffan|brian|liam|maged|majed|tarik|hamed|naayf|shakir|fahed|omar|hamdan|bassel|moaz|zayd|jamal|saleh|rami|taim|abdullah)\b/i;
const isMaleVoice = (v: SpeechSynthesisVoice) => !/female|woman/i.test(v.name) && MALE_NAMES.test(v.name);

export function useGuideVoice(lang: GuideLang, muted: boolean) {
  const [caption, setCaption] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [lipsync, setLipsync] = useState(false);
  /** The last line could only be shown as a caption (no audio, no phone voice). */
  const [silent, setSilent] = useState(false);
  const faceRef = useRef<HTMLDivElement | null>(null);
  const voice = useRef<SpeechSynthesisVoice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const stopAudio = useRef<(() => void) | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const gen = useRef(0);
  const blobs = useRef(new Map<string, Promise<Blob>>());
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  // Pick a voice for the language; voices load asynchronously on most browsers.
  useEffect(() => {
    if (!supported) return;
    const pick = () => {
      const all = window.speechSynthesis.getVoices();
      const mine = all.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(lang));
      // Abdullah is a man: only ever fall back to a male phone voice, otherwise captions only.
      const male = mine.filter(isMaleVoice);
      const prefer = lang === "ar" ? ["ar-ae", "ar-sa"] : ["en-gb", "en-us"];
      voice.current =
        prefer.map((p) => male.find((v) => v.lang.toLowerCase().replace("_", "-") === p)).find(Boolean) ?? male[0] ?? null;
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", pick);
  }, [lang, supported]);

  // iOS only lets a page make sound after a tap: unlock speech and Web Audio on the first touch.
  useEffect(() => {
    const unlock = () => {
      if (supported) {
        try {
          const u = new SpeechSynthesisUtterance(" ");
          u.volume = 0;
          window.speechSynthesis.speak(u);
        } catch {
          /* ignore */
        }
      }
      try {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AC && !ctx.current) ctx.current = new AC();
        void ctx.current?.resume();
      } catch {
        /* no Web Audio: clips play through an <audio> element instead */
      }
    };
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, [supported]);

  const stopAll = useCallback(() => {
    gen.current++;
    queue.current = Promise.resolve();
    stopAudio.current?.();
    stopAudio.current = null;
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      stopAll();
      void ctx.current?.close().catch(() => undefined);
    },
    [stopAll],
  );

  useEffect(() => {
    if (muted) {
      stopAll();
      setSpeaking(false);
      setLipsync(false);
    }
  }, [muted, stopAll]);

  /** Fetch audio once per URL/text and keep it for the session (credits are spent only once per line). */
  const load = useCallback((key: string, req: () => Promise<Response>) => {
    let p = blobs.current.get(key);
    if (!p) {
      p = req().then(async (res) => {
        // A signed-out request is redirected to an HTML page: only accept real audio.
        if (!res.ok || !res.headers.get("content-type")?.startsWith("audio/")) throw new Error(`audio ${res.status}`);
        return res.blob();
      });
      p.catch(() => blobs.current.delete(key));
      blobs.current.set(key, p);
    }
    return p;
  }, []);

  /** Play a blob; resolves when it ends. Drives the mouth from the audio when Web Audio is running. */
  const playBlob = useCallback(async (blob: Blob, my: number) => {
    const ac = ctx.current;
    if (ac && ac.state === "running") {
      const buf = await ac.decodeAudioData(await blob.arrayBuffer());
      if (my !== gen.current) return;
      await new Promise<void>((done) => {
        const src = ac.createBufferSource();
        const an = ac.createAnalyser();
        an.fftSize = 512;
        src.buffer = buf;
        src.connect(an);
        an.connect(ac.destination);
        const data = new Uint8Array(an.fftSize);
        let raf = 0;
        let level = 0;
        const tick = () => {
          an.getByteTimeDomainData(data);
          let sum = 0;
          for (const v of data) sum += ((v - 128) / 128) ** 2;
          // Fast open, slower close reads as speech rather than flicker.
          const rms = Math.min(1, Math.sqrt(sum / data.length) * 4);
          level = rms > level ? rms : level * 0.8 + rms * 0.2;
          faceRef.current?.style.setProperty("--mouth", level.toFixed(3));
          raf = requestAnimationFrame(tick);
        };
        const finish = () => {
          cancelAnimationFrame(raf);
          faceRef.current?.style.setProperty("--mouth", "0");
          setLipsync(false);
          setSpeaking(false);
          try {
            src.disconnect();
            an.disconnect();
          } catch {
            /* already gone */
          }
          done();
        };
        src.onended = finish;
        stopAudio.current = () => {
          src.onended = null;
          try {
            src.stop();
          } catch {
            /* not started */
          }
          finish();
        };
        if (timer.current) clearTimeout(timer.current);
        setSilent(false);
        setLipsync(true);
        setSpeaking(true);
        src.start();
        tick();
      });
      return;
    }
    // No running AudioContext (no tap yet, or unsupported): a plain <audio> element, CSS mouth animation.
    const url = URL.createObjectURL(blob);
    const el = new Audio(url);
    try {
      await new Promise<void>((done, fail) => {
        const finish = () => {
          setSpeaking(false);
          done();
        };
        el.onended = finish;
        el.onerror = () => fail(new Error("audio element error"));
        stopAudio.current = () => {
          el.pause();
          finish();
        };
        if (my !== gen.current) return finish();
        el.play().then(() => {
          if (timer.current) clearTimeout(timer.current);
          setSilent(false);
          setSpeaking(true);
        }, fail);
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }, []);

  const mouthOnly = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setSpeaking(true);
    timer.current = setTimeout(() => setSpeaking(false), Math.min(5000, 600 + text.length * 55));
  }, []);

  /** The phone's own voice; resolves when the line is done (or could not be spoken). */
  const speakLocal = useCallback(
    (text: string) =>
      new Promise<void>((done) => {
        if (!supported || !voice.current) {
          setSilent(true);
          mouthOnly(text);
          return done();
        }
        const synth = window.speechSynthesis;
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice.current;
        u.lang = voice.current.lang;
        u.rate = 1;
        setSilent(false);
        const end = () => {
          clearTimeout(guard);
          if (!synth.speaking && !synth.pending) setSpeaking(false);
          done();
        };
        // Some browsers never fire onend/onerror: don't let the queue stall.
        const guard = setTimeout(end, 2000 + text.length * 120);
        u.onstart = () => {
          if (timer.current) clearTimeout(timer.current);
          setSpeaking(true);
        };
        u.onend = u.onerror = end;
        synth.speak(u);
        // Some browsers never fire onstart (e.g. blocked before a tap): animate anyway.
        mouthOnly(text);
      }),
    [supported, mouthOnly],
  );

  const play = useCallback(
    async (line: Line, my: number) => {
      if (my !== gen.current) return;
      const sources: (() => Promise<Blob>)[] = [];
      if (line.server && navigator.onLine !== false)
        sources.push(() =>
          load(`tts:${lang}:${line.text}`, () =>
            fetch("/api/tts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: line.text, lang }),
              signal: AbortSignal.timeout(4000),
            }),
          ),
        );
      if (line.clip && hasClip(lang, line.clip)) {
        const url = clipUrl(lang, line.clip);
        sources.push(() => load(url, () => fetch(url)));
      }
      for (const get of sources) {
        try {
          const blob = await get();
          if (my !== gen.current) return;
          await playBlob(blob, my);
          return;
        } catch {
          /* try the next source */
        }
      }
      if (my !== gen.current) return;
      await speakLocal(line.text);
    },
    [lang, load, playBlob, speakLocal],
  );

  /** Show the caption and speak it. */
  const say = useCallback(
    (text: string, opts: SayOpts = {}) => {
      setCaption(text);
      if (muted) return mouthOnly(text);
      if (opts.interrupt) stopAll();
      const my = gen.current;
      const line: Line = { text, clip: opts.clip, server: opts.server };
      queue.current = queue.current.then(() => play(line, my)).catch(() => undefined);
    },
    [muted, mouthOnly, stopAll, play],
  );

  return { say, caption, speaking, lipsync, faceRef, hasVoice: !silent };
}
