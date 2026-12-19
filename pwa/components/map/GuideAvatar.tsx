"use client";

import type { Ref } from "react";
import { AbdullahFigure } from "@/components/Abdullah";

/**
 * Festival guide "Abdullah": an Emirati man in a white kandura and ghutra with a black agal (components/Abdullah.tsx).
 * The mouth moves while he speaks (in time with the audio for ElevenLabs lines);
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

/** Abdullah's face for the map guide and the "show guide" button: Dawit's artwork, the same everywhere in the app. */
export function GuideFigure({ size = 78 }: { size?: number }) {
  return <AbdullahFigure width={size} />;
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
