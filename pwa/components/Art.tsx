/* SVG illustrations and icons ported from liwa-prototype.html. No external images. */
import type { CSSProperties, ReactNode } from "react";
import type { ArtKey, CoverKey } from "@/lib/data";

/** Shared <symbol> definitions. Rendered once in the root layout. */
export function SvgSymbols() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <symbol id="palm" viewBox="0 0 60 100">
          <path d="M31 100 C32 78 28 58 31 38" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <g fill="currentColor">
            <path d="M31 38 C22 28 10 28 1 40 C12 33 21 34 31 40Z" />
            <path d="M31 38 C26 22 15 16 5 20 C16 21 24 28 30 40Z" />
            <path d="M31 38 C30 22 36 10 46 8 C38 15 34 25 32 40Z" />
            <path d="M31 38 C40 26 52 26 59 36 C49 31 41 33 32 40Z" />
            <path d="M31 38 C39 34 50 40 54 52 C46 43 39 40 31 40Z" />
            <path d="M31 38 C23 36 13 42 9 54 C17 45 24 41 31 40Z" />
            <circle cx="27" cy="44" r="2.6" />
            <circle cx="32" cy="45" r="2.6" />
            <circle cx="29.5" cy="48.5" r="2.4" />
          </g>
        </symbol>
        <symbol id="dates" viewBox="0 0 120 90">
          <ellipse cx="60" cy="78" rx="52" ry="9" fill="#C9A877" />
          <path d="M10 62 Q60 96 110 62 L104 72 Q60 98 16 72Z" fill="#B88A55" />
          <g fill="#8A4B22" stroke="#6E3815" strokeWidth="1">
            <ellipse cx="34" cy="58" rx="9" ry="14" transform="rotate(-30 34 58)" />
            <ellipse cx="50" cy="52" rx="9" ry="14" transform="rotate(-10 50 52)" />
            <ellipse cx="68" cy="52" rx="9" ry="14" transform="rotate(12 68 52)" />
            <ellipse cx="85" cy="58" rx="9" ry="14" transform="rotate(30 85 58)" />
            <ellipse cx="42" cy="66" rx="9" ry="13" transform="rotate(-50 42 66)" fill="#9C5A2B" />
            <ellipse cx="60" cy="64" rx="9" ry="13" transform="rotate(80 60 64)" fill="#9C5A2B" />
            <ellipse cx="77" cy="66" rx="9" ry="13" transform="rotate(50 77 66)" fill="#9C5A2B" />
          </g>
          <g fill="#fff" opacity=".35">
            <ellipse cx="47" cy="46" rx="2" ry="5" transform="rotate(-10 47 46)" />
            <ellipse cx="66" cy="46" rx="2" ry="5" transform="rotate(12 66 46)" />
          </g>
        </symbol>
        <symbol id="honey" viewBox="0 0 80 90">
          <rect x="22" y="8" width="36" height="12" rx="3" fill="#8A6A3A" />
          <path d="M16 26 Q16 20 22 20 H58 Q64 20 64 26 V76 Q64 84 56 84 H24 Q16 84 16 76Z" fill="#E0A53A" />
          <path d="M16 40 H64 V48 H16Z" fill="#F4E4C2" />
          <path d="M22 28 V70" stroke="#fff" strokeWidth="3" opacity=".35" strokeLinecap="round" />
        </symbol>
        <symbol id="syrup" viewBox="0 0 80 90">
          <rect x="33" y="4" width="14" height="12" rx="2" fill="#3E6B48" />
          <path d="M34 16 H46 V28 Q60 34 60 48 V80 Q60 86 54 86 H26 Q20 86 20 80 V48 Q20 34 34 28Z" fill="#5A2E16" />
          <rect x="24" y="52" width="32" height="20" rx="3" fill="#F2E8D8" />
          <path d="M30 62h20" stroke="#BF6440" strokeWidth="2" />
        </symbol>
        <symbol id="basket" viewBox="0 0 90 80">
          <path d="M14 30 Q45 2 76 30" fill="none" stroke="#A57B42" strokeWidth="4" />
          <path d="M8 32 H82 L74 74 Q73 78 68 78 H22 Q17 78 16 74Z" fill="#C99A5B" />
          <g stroke="#A57B42" strokeWidth="2">
            <path d="M11 44H79M13 56H77M15 67H75" />
            <path d="M26 32 30 78M45 32V78M64 32 60 78" opacity=".6" />
          </g>
        </symbol>
        <symbol id="greens" viewBox="0 0 90 80">
          <path d="M45 76 C30 60 18 40 22 18 C34 28 42 48 45 76Z" fill="#5B8B5E" />
          <path d="M45 76 C60 60 72 40 68 18 C56 28 48 48 45 76Z" fill="#4C7A4F" />
          <path d="M45 76 C42 50 44 26 45 6 C48 26 50 50 45 76Z" fill="#6E9F68" />
          <rect x="36" y="66" width="18" height="8" rx="2" fill="#BF6440" />
        </symbol>
        <symbol id="herbs" viewBox="0 0 90 80">
          <g fill="none" stroke="#4C7A4F" strokeWidth="2.4" strokeLinecap="round">
            <path d="M45 74 C44 54 36 36 26 22" />
            <path d="M45 74 C46 52 50 34 60 18" />
            <path d="M45 74 V12" />
          </g>
          <g fill="#6E9F68">
            <ellipse cx="28" cy="26" rx="7" ry="4" transform="rotate(-40 28 26)" />
            <ellipse cx="34" cy="38" rx="7" ry="4" transform="rotate(30 34 38)" />
            <ellipse cx="58" cy="22" rx="7" ry="4" transform="rotate(40 58 22)" />
            <ellipse cx="54" cy="36" rx="7" ry="4" transform="rotate(-30 54 36)" />
            <ellipse cx="45" cy="14" rx="4" ry="7" />
            <ellipse cx="40" cy="28" rx="6" ry="3.5" transform="rotate(-20 40 28)" fill="#5B8B5E" />
            <ellipse cx="50" cy="28" rx="6" ry="3.5" transform="rotate(20 50 28)" fill="#5B8B5E" />
          </g>
          <rect x="36" y="62" width="18" height="9" rx="2" fill="#BF6440" />
        </symbol>
      </defs>
    </svg>
  );
}

/** <svg><use href="#id"/></svg> */
export function Use({ id, width, height, style, className }: { id: string; width: number; height: number; style?: CSSProperties; className?: string }) {
  return (
    <svg width={width} height={height} style={style} className={className} aria-hidden="true">
      <use href={`#${id}`} />
    </svg>
  );
}

const ART: Record<ArtKey, { id: string; ratio: number; style?: CSSProperties }> = {
  dates: { id: "dates", ratio: 90 / 120 },
  datesLight: { id: "dates", ratio: 90 / 120, style: { filter: "hue-rotate(15deg) saturate(.8) brightness(1.15)" } },
  syrup: { id: "syrup", ratio: 90 / 80 },
  basket: { id: "basket", ratio: 80 / 90 },
  honey: { id: "honey", ratio: 90 / 80 },
  honeyDark: { id: "honey", ratio: 90 / 80, style: { filter: "saturate(1.1) brightness(.8) hue-rotate(-8deg)" } },
  greens: { id: "greens", ratio: 80 / 90 },
  herbs: { id: "herbs", ratio: 80 / 90 },
};

/** Product illustration that fits inside a w×h box. */
export function ProductArt({ art, width, height }: { art: ArtKey; width: number; height: number }) {
  const a = ART[art];
  // Fit by the tighter side, keeping the symbol's proportions.
  const w = Math.min(width, height / a.ratio);
  const h = w * a.ratio;
  return <Use id={a.id} width={Math.round(w)} height={Math.round(h)} style={a.style} />;
}

/** Farm cover scenes used on cards (224×110) and the profile (358×170). */
export function FarmCover({ cover, big = false }: { cover: CoverKey; big?: boolean }) {
  if (big) {
    if (cover === "palms")
      return (
        <svg viewBox="0 0 358 170" width="100%" height="170" preserveAspectRatio="xMidYMax slice" style={{ color: "#476346" }} aria-hidden="true">
          <svg x="10" y="20" width="70" height="120"><use href="#palm" /></svg>
          <svg x="80" y="44" width="54" height="96"><use href="#palm" /></svg>
          <svg x="140" y="10" width="78" height="134"><use href="#palm" /></svg>
          <svg x="220" y="40" width="56" height="100"><use href="#palm" /></svg>
          <svg x="280" y="22" width="70" height="120"><use href="#palm" /></svg>
          <path d="M0 136 Q180 116 358 136 V170 H0Z" fill="#C79A5E" />
          <path d="M0 152 Q180 140 358 150 V170 H0Z" fill="#B88A50" />
        </svg>
      );
    if (cover === "honey")
      return (
        <svg viewBox="0 0 358 170" width="100%" height="170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <circle cx="270" cy="50" r="30" fill="#F6D9A0" />
          <g style={{ color: "#8C7A4A" }} opacity=".55">
            <svg x="12" y="40" width="56" height="96"><use href="#palm" /></svg>
            <svg x="296" y="50" width="48" height="84"><use href="#palm" /></svg>
          </g>
          <svg x="96" y="38" width="90" height="102"><use href="#honey" /></svg>
          <svg x="178" y="58" width="70" height="80"><use href="#honey" /></svg>
          <path d="M0 140 Q180 122 358 140 V170 H0Z" fill="#D2A363" />
          <path d="M0 156 Q180 146 358 154 V170 H0Z" fill="#C18F4F" />
        </svg>
      );
    return (
      <svg viewBox="0 0 358 170" width="100%" height="170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <svg x="30" y="40" width="100" height="100"><use href="#greens" /></svg>
        <svg x="128" y="30" width="100" height="110"><use href="#herbs" /></svg>
        <svg x="226" y="44" width="96" height="96"><use href="#greens" /></svg>
        <path d="M0 136 Q180 124 358 136 V170 H0Z" fill="#9DB58A" />
        <path d="M0 154 Q180 144 358 152 V170 H0Z" fill="#87A174" />
      </svg>
    );
  }
  if (cover === "palms")
    return (
      <svg viewBox="0 0 224 110" width="224" height="110" style={{ color: "#4F6B47" }} aria-hidden="true">
        <svg x="20" y="10" width="54" height="90"><use href="#palm" /></svg>
        <svg x="70" y="26" width="40" height="70"><use href="#palm" /></svg>
        <svg x="150" y="14" width="50" height="84"><use href="#palm" /></svg>
        <path d="M0 92 Q112 78 224 92 V110 H0Z" fill="#C99C60" />
      </svg>
    );
  if (cover === "honey")
    return (
      <svg viewBox="0 0 224 110" width="224" height="110" aria-hidden="true">
        <circle cx="160" cy="40" r="18" fill="#F6D9A0" />
        <svg x="70" y="18" width="70" height="80"><use href="#honey" /></svg>
        <path d="M0 96 Q112 84 224 96 V110 H0Z" fill="#D2A363" />
      </svg>
    );
  return (
    <svg viewBox="0 0 224 110" width="224" height="110" aria-hidden="true">
      <svg x="40" y="20" width="70" height="70"><use href="#greens" /></svg>
      <svg x="110" y="28" width="60" height="60"><use href="#greens" /></svg>
      <path d="M0 96 Q112 86 224 96 V110 H0Z" fill="#9DB58A" />
    </svg>
  );
}

export const COVER_BG: Record<CoverKey, string> = {
  palms: "linear-gradient(#EAD9B8,#D9BC88)",
  honey: "linear-gradient(#F3E2BE,#E9C584)",
  greens: "linear-gradient(#E1E9D5,#C6D5B4)",
};

export const COVER_BG_BIG: Record<CoverKey, string> = {
  palms: "linear-gradient(#F0E2C6,#DCC08E)",
  honey: "linear-gradient(#F6E8C8,#EBCB8E)",
  greens: "linear-gradient(#E6EDDC,#C9D8B6)",
};

/** Farm avatar contents: palm for date farms, jar for honey, leaves for greens. */
export function FarmGlyph({ cover, size = 34 }: { cover: CoverKey; size?: number }) {
  if (cover === "honey") return <Use id="honey" width={size} height={size * 1.1} />;
  if (cover === "greens") return <Use id="greens" width={size * 1.1} height={size} />;
  return <Use id="palm" width={size} height={size * 1.18} style={{ color: "#F2E8D8" }} />;
}

export function HeroScene() {
  return (
    <svg viewBox="0 0 358 150" width="100%" height="150" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
      <circle cx="290" cy="40" r="26" fill="#F3C98B" opacity=".75" />
      <path d="M0 92 C70 60 130 72 190 86 S300 66 358 78 V150 H0Z" fill="#E7C998" />
      <g style={{ color: "#55704F" }}>
        <svg x="40" y="30" width="44" height="74"><use href="#palm" /></svg>
        <svg x="72" y="46" width="32" height="54"><use href="#palm" /></svg>
        <svg x="250" y="44" width="36" height="58"><use href="#palm" /></svg>
      </g>
      <path d="M0 112 C90 86 160 100 230 112 S320 96 358 104 V150 H0Z" fill="#DDB57A" />
      <g fill="#BF6440" opacity=".9">
        <path d="M170 118 l14 -16 l14 16Z" />
        <path d="M196 120 l11 -13 l11 13Z" fill="#A9583A" />
      </g>
      <path d="M0 132 C100 118 200 124 358 126 V150 H0Z" fill="#CFA367" />
    </svg>
  );
}

export function HubMap() {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
      <rect width="64" height="64" fill="#EAD9B8" />
      <path d="M0 44 Q32 30 64 42 V64 H0Z" fill="#DCC08E" />
      <path d="M8 0 Q24 30 56 64" stroke="#fff" strokeWidth="4" fill="none" opacity=".8" />
      <g fill="#C9A877">
        <path d="M40 20l5-6 5 6z" />
        <path d="M48 26l4-5 4 5z" />
      </g>
      <circle cx="26" cy="30" r="9" fill="#BF6440" />
      <circle cx="26" cy="30" r="3.5" fill="#fff" />
    </svg>
  );
}

/* ---------- icons ---------- */

type IconProps = { size?: number; className?: string; color?: string };
const stroke = (size: number, children: ReactNode, sw = 2, color = "currentColor", className?: string) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    {children}
  </svg>
);

export const IconBack = ({ size = 18, color }: IconProps) => stroke(size, <path d="M14.5 4L7 12l7.5 8" />, 2.2, color, "flip");
export const IconChevron = ({ size = 16, color = "#9a9888" }: IconProps) => stroke(size, <path d="M9 5l7 7-7 7" />, 2.2, color, "flip");
export const IconArrow = ({ size = 16, color = "#fff" }: IconProps) => stroke(size, <path d="M4 12h15M13 6l6 6-6 6" />, 2.4, color, "flip");
export const IconCart = ({ size = 20, color }: IconProps) =>
  stroke(size, <><path d="M3 4h2.5l2.2 11h10.6l2.2-7.5H6.6" /><circle cx="9.5" cy="19.5" r="1.4" /><circle cx="17" cy="19.5" r="1.4" /></>, 1.9, color);
export const IconHome = ({ size = 22, color }: IconProps) => stroke(size, <><path d="M3 11l9-7 9 7v9H3z" /><path d="M9.5 20v-5.5h5V20" /></>, 1.9, color);
export const IconUser = ({ size = 22, color }: IconProps) => stroke(size, <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>, 1.9, color);
export const IconFarms = ({ size = 22, color }: IconProps) =>
  stroke(size, <><path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>, 1.9, color);
export const IconOrders = ({ size = 22, color }: IconProps) =>
  stroke(size, <><rect x="4" y="3" width="16" height="18" rx="2.5" /><path d="M8 8h8M8 12h8M8 16h5" /></>, 1.9, color);
export const IconChat = ({ size = 22, color }: IconProps) =>
  stroke(size, <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></>, 1.9, color);
export const IconPin = ({ size = 14, color }: IconProps) =>
  stroke(size, <><path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>, 2, color);
export const IconCheck = ({ size = 14, color }: IconProps) => stroke(size, <path d="M5 12l5 5 9-10" />, 2.6, color);
export const IconCalendar = ({ size = 14, color }: IconProps) =>
  stroke(size, <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>, 2, color);
export const IconShare = ({ size = 16, color }: IconProps) => stroke(size, <path d="M12 3v13M7 8l5-5 5 5M5 14v6h14v-6" />, 2, color);
export const IconSearch = ({ size = 18, color = "#6F7062" }: IconProps) => stroke(size, <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>, 2, color);
export const IconPlus = ({ size = 24, color = "#6F7062" }: IconProps) => stroke(size, <path d="M12 5v14M5 12h14" />, 2, color);
export const IconTrash = ({ size = 16, color }: IconProps) =>
  stroke(size, <><path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13" /></>, 1.9, color);
export const IconSend = ({ size = 18, color = "#fff" }: IconProps) => stroke(size, <path d="M4 12l16-8-6 16-2.5-6.5z" />, 2, color, "flip");
export const IconMic = ({ color = "#fff" }: IconProps) => (
  <svg width="18" height="20" viewBox="0 0 18 22" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <rect x="5" y="1" width="8" height="13" rx="4" />
    <path d="M1 10a8 8 0 0016 0M9 18v3" />
  </svg>
);
export const IconDots = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
    <circle cx="12" cy="5" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="12" cy="19" r="2" />
  </svg>
);
export const IconPlay = () => (
  <svg width="12" height="14" viewBox="0 0 12 14" fill="#fff" aria-hidden="true">
    <path d="M1 1l10 6-10 6z" />
  </svg>
);
export const IconPause = () => (
  <svg width="12" height="14" viewBox="0 0 12 14" fill="#fff" aria-hidden="true">
    <rect x="1" y="1" width="3.5" height="12" rx="1" />
    <rect x="7.5" y="1" width="3.5" height="12" rx="1" />
  </svg>
);
export const IconCalendarStrip = () => (
  <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
    <rect width="34" height="34" rx="10" fill="#4A5636" />
    <rect x="8" y="10" width="18" height="16" rx="3" fill="none" stroke="#E6D3B0" strokeWidth="1.8" />
    <path d="M8 15h18M13 7v5M21 7v5" stroke="#E6D3B0" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
export const IconCardPay = () => (
  <svg width="14" height="12" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="1" y="1" width="22" height="16" rx="3" />
    <path d="M1 6h22" />
  </svg>
);
export const IconNfc = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M8 8a6 6 0 010 8M12 5a10 10 0 010 14M4 11a2 2 0 010 2" />
  </svg>
);
export const IconCash = () => (
  <svg width="15" height="12" viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="1" y="1" width="24" height="16" rx="2" />
    <circle cx="13" cy="9" r="3.5" />
  </svg>
);
