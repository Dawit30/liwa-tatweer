"use client";

import type { Ref } from "react";

/**
 * Festival guide "Abdullah": an illustrated Emirati man in a white kandura and ghutra with a black agal.
 * Inline SVG only. The mouth moves while he speaks (in time with the audio for ElevenLabs lines);
 * captions always show beside him.
 */
export function GuideAvatar(props: {
  text: string;
  speaking: boolean;
  /** The mouth follows the audio's loudness (`--mouth` on the face) instead of the looped animation. */
  lipsync?: boolean;
  faceRef?: Ref<HTMLDivElement>;
  /** Tap Abdullah to hear him say hello (also unlocks sound on iOS). */
  onTalk?: () => void;
  muted: boolean;
  note: string | null;
  label: string;
  muteLabel: string;
  hideLabel: string;
  onMute: () => void;
  onHide: () => void;
  rtl: boolean;
}) {
  return (
    <div className="fguide" aria-live="polite">
      <div
        ref={props.faceRef}
        className={`fguide-face${props.speaking ? " talking" : ""}${props.lipsync ? " lipsync" : ""}`}
        role={props.onTalk ? "button" : undefined}
        tabIndex={props.onTalk ? 0 : undefined}
        aria-label={props.onTalk ? props.label : undefined}
        onClick={props.onTalk}
        onKeyDown={(e) => {
          if (props.onTalk && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            props.onTalk();
          }
        }}
      >
        <GuideFigure />
      </div>
      <div className="fguide-bubble" dir={props.rtl ? "rtl" : "ltr"}>
        <div className="fguide-head">
          <b>{props.label}</b>
          <button onClick={props.onMute} aria-label={props.muteLabel} title={props.muteLabel}>
            {props.muted ? <SpeakerOff /> : <SpeakerOn />}
          </button>
          <button onClick={props.onHide} aria-label={props.hideLabel} title={props.hideLabel}>×</button>
        </div>
        <p>{props.text}</p>
        {props.note && <small>{props.note}</small>}
      </div>
    </div>
  );
}

export function GuideFigure({ size = 78 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 100 115" aria-hidden="true">
      <circle cx="50" cy="60" r="50" fill="#F3E7CF" />
      {/* kandura */}
      <path d="M10 115 C12 98 28 89 50 89 C72 89 88 98 90 115 Z" fill="#FFFFFF" stroke="#E2DCCF" strokeWidth="1" />
      <path d="M43 90 Q50 97 57 90" fill="none" stroke="#D8D1C2" strokeWidth="1.4" />
      <path d="M50 95 L50 110" stroke="#DCD5C6" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="50" cy="111.5" rx="1.8" ry="2.6" fill="#DCD5C6" />
      {/* neck */}
      <path d="M43 70 L57 70 L56 88 Q50 92 44 88 Z" fill="#B97E55" />
      {/* ghutra, falling over the shoulders */}
      <path
        d="M50 18 C27 18 21 37 23 57 C24 74 19 89 12 104 C19 107 28 105 32 101 C34 89 36 79 38 71 L62 71 C64 79 66 89 68 101 C72 105 81 107 88 104 C81 89 76 74 77 57 C79 37 73 18 50 18 Z"
        fill="#FFFFFF"
        stroke="#E2DCCF"
        strokeWidth="1"
      />
      <path d="M27 62 C27 78 23 90 17 102 M73 62 C73 78 77 90 83 102" fill="none" stroke="#ECE7DD" strokeWidth="2" />
      {/* face */}
      <ellipse cx="50" cy="56" rx="16.5" ry="20" fill="#C68B5E" />
      <ellipse cx="34" cy="57" rx="2.4" ry="4" fill="#B97E55" />
      <ellipse cx="66" cy="57" rx="2.4" ry="4" fill="#B97E55" />
      {/* beard and moustache */}
      <path d="M34.5 58 C35 72 42 78.5 50 78.5 C58 78.5 65 72 65.5 58 C63 68 57.5 72.5 50 72.5 C42.5 72.5 37 68 34.5 58 Z" fill="#2A211C" />
      <path d="M42.5 64.5 Q50 61 57.5 64.5 Q50 66.5 42.5 64.5 Z" fill="#2A211C" />
      {/* mouth: animated while speaking */}
      <ellipse className="fguide-mouth" cx="50" cy="68.6" rx="4" ry="1.4" fill="#6B2E2A" />
      {/* eyes, brows, nose */}
      <path d="M38.5 47 Q43 44.6 47 46.6 M53 46.6 Q57 44.6 61.5 47" fill="none" stroke="#2A211C" strokeWidth="1.9" strokeLinecap="round" />
      <g className="fguide-eyes">
        <ellipse cx="43" cy="52.5" rx="2.1" ry="2.5" fill="#2A211C" />
        <ellipse cx="57" cy="52.5" rx="2.1" ry="2.5" fill="#2A211C" />
        <circle cx="43.7" cy="51.7" r=".6" fill="#fff" />
        <circle cx="57.7" cy="51.7" r=".6" fill="#fff" />
      </g>
      <path d="M50 54 Q47.6 60 50.6 61" fill="none" stroke="#A8704A" strokeWidth="1.4" strokeLinecap="round" />
      {/* ghutra over the forehead */}
      <path d="M31.5 50 C31 33 40 28.5 50 28.5 C60 28.5 69 33 68.5 50 C64 41.5 58 39 50 39 C42 39 36 41.5 31.5 50 Z" fill="#FFFFFF" stroke="#E2DCCF" strokeWidth="1" />
      {/* agal: double black cord */}
      <path d="M28.5 33.5 Q50 42.5 71.5 33.5" fill="none" stroke="#1C1C1C" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M28.5 28.5 Q50 37.5 71.5 28.5" fill="none" stroke="#1C1C1C" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

function SpeakerOn() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />
    </svg>
  );
}
function SpeakerOff() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M17 9l5 6M22 9l-5 6" />
    </svg>
  );
}
