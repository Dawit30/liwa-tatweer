"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Speaks guide lines with the browser's speechSynthesis in the app language.
 * Where the phone has no voice for that language (often Arabic), it stays silent
 * and the caption carries the message; the avatar still "talks" for a moment.
 */
export function useGuideVoice(lang: "en" | "ar", muted: boolean) {
  const [caption, setCaption] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [hasVoice, setHasVoice] = useState(true);
  const voice = useRef<SpeechSynthesisVoice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  // Pick a voice for the language; voices load asynchronously on most browsers.
  useEffect(() => {
    if (!supported) {
      setHasVoice(false);
      return;
    }
    const pick = () => {
      const all = window.speechSynthesis.getVoices();
      const mine = all.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(lang));
      const prefer = lang === "ar" ? ["ar-ae", "ar-sa"] : ["en-gb", "en-us"];
      voice.current =
        prefer.map((p) => mine.find((v) => v.lang.toLowerCase().replace("_", "-") === p)).find(Boolean) ?? mine[0] ?? null;
      // An empty list can mean "not loaded yet": only report a missing voice once some voices exist.
      setHasVoice(voice.current !== null || all.length === 0);
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", pick);
  }, [lang, supported]);

  // iOS only lets a page speak after a tap: speak an empty line on the first touch.
  useEffect(() => {
    if (!supported) return;
    const unlock = () => {
      try {
        const u = new SpeechSynthesisUtterance(" ");
        u.volume = 0;
        window.speechSynthesis.speak(u);
      } catch {
        /* ignore */
      }
      window.removeEventListener("pointerdown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, [supported]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (supported) window.speechSynthesis.cancel();
    },
    [supported],
  );

  useEffect(() => {
    if (muted && supported) window.speechSynthesis.cancel();
  }, [muted, supported]);

  /** Show the caption and speak it. `interrupt` drops whatever is still queued. */
  const say = useCallback(
    (text: string, interrupt = false) => {
      setCaption(text);
      const mouthOnly = () => {
        if (timer.current) clearTimeout(timer.current);
        setSpeaking(true);
        timer.current = setTimeout(() => setSpeaking(false), Math.min(5000, 600 + text.length * 55));
      };
      if (muted || !supported || !voice.current) return mouthOnly();
      const synth = window.speechSynthesis;
      if (interrupt) synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice.current;
      u.lang = voice.current.lang;
      u.rate = 1;
      u.onstart = () => {
        if (timer.current) clearTimeout(timer.current);
        setSpeaking(true);
      };
      u.onend = u.onerror = () => {
        if (!synth.speaking && !synth.pending) setSpeaking(false);
      };
      synth.speak(u);
      // Some browsers never fire onstart (e.g. blocked before a tap): animate anyway.
      mouthOnly();
    },
    [muted, supported],
  );

  return { say, caption, speaking, hasVoice: supported && hasVoice };
}
