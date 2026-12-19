"use client";

import "@/app/abdullah.css";
import { useEffect, useRef, useState } from "react";
import { useGuideVoice } from "@/components/map/useGuideVoice";
import { useStore } from "@/lib/store";

type L = { en: string; ar: string };

/**
 * Abdullah, the Hayyak guide, drawn from Dawit's artwork: a closed-mouth and an open-mouth frame,
 * stacked so the open one shows while he talks (`.talking`) or follows the audio level (`.lipsync`, `--mouth`).
 * "bust" is head and shoulders (map guide, greeters); "full" is the upper body.
 */
export function AbdullahFigure({ variant = "bust", width = 78, className = "" }: { variant?: "bust" | "full"; width?: number; className?: string }) {
  return (
    <span className={`abd-fig ${className}`} style={{ width }} aria-hidden="true">
      <img src={`/abdullah/${variant}-closed.webp`} alt="" width={240} height={variant === "bust" ? 246 : 359} draggable={false} />
      <img className="abd-open" src={`/abdullah/${variant}-open.webp`} alt="" width={240} height={variant === "bust" ? 246 : 359} draggable={false} />
    </span>
  );
}

const NAME: L = { en: "Abdullah", ar: "عبدالله" };
const HEAR: L = { en: "Hear Abdullah", ar: "استمع لعبدالله" };
const STOP: L = { en: "Not now", ar: "ليس الآن" };
const CLOSE: L = { en: "Close", ar: "إغلاق" };

/**
 * A greeting from Abdullah: speech bubble plus his recorded voice (ElevenLabs clip, same voice as the map guide).
 * Sound starts only after a tap (iOS rule); tapping him again replays. Dismissal is remembered per `id`.
 */
export function AbdullahGreeter(props: {
  id: string;
  text: L;
  clip: string;
  children?: React.ReactNode;
  /** Called once he has finished speaking (e.g. to highlight the choices he asked about). */
  onSpoken?: () => void;
}) {
  const { tr, lang } = useStore();
  const key = `liwa:abd:${props.id}`;
  const [hidden, setHidden] = useState(true);
  const voice = useGuideVoice(lang === "ar" ? "ar" : "en", false);
  const started = useRef(false);
  const was = useRef(false);

  useEffect(() => {
    try {
      setHidden(localStorage.getItem(key) === "closed");
    } catch {
      setHidden(false);
    }
  }, [key]);

  useEffect(() => {
    if (was.current && !voice.speaking && started.current) props.onSpoken?.();
    was.current = voice.speaking;
  }, [voice.speaking]); // eslint-disable-line react-hooks/exhaustive-deps

  if (hidden) return null;
  const talk = () => {
    started.current = true;
    voice.say(tr(props.text), { interrupt: true, clip: props.clip });
  };
  const close = () => {
    try {
      localStorage.setItem(key, "closed");
    } catch {
      /* ignore */
    }
    setHidden(true);
  };

  return (
    <div className="abd-greet" aria-live="polite">
      <div
        ref={voice.faceRef}
        className={`abd-face${voice.speaking ? " talking" : ""}${voice.lipsync ? " lipsync" : ""}`}
        role="button"
        tabIndex={0}
        aria-label={tr(HEAR)}
        onClick={talk}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            talk();
          }
        }}
      >
        <AbdullahFigure width={92} />
      </div>
      <div className="abd-bubble" dir={lang === "ar" ? "rtl" : "ltr"}>
        <button className="abd-x" onClick={close} aria-label={tr(CLOSE)} title={tr(CLOSE)}>×</button>
        <b>{tr(NAME)}</b>
        <p>{tr(props.text)}</p>
        <div className="abd-actions">
          <button onClick={talk}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              <path d="M16.5 8.5a5 5 0 010 7" />
            </svg>
            {tr(HEAR)}
          </button>
          {props.children}
          <button className="abd-ghost" onClick={close}>{tr(STOP)}</button>
        </div>
      </div>
    </div>
  );
}
