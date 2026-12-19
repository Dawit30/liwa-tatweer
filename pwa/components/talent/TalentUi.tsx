"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Provider, TalentRole } from "@/lib/talent";
import { LANG_NAME, ROLE_LABEL, TALENT_T } from "@/lib/talent";
import { arDigits, money } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { IconChevron } from "@/components/Art";

/** Role glyph: speech bubbles for translators, a camera for photographers. */
export function RoleIcon({ role, size = 14, color = "#fff" }: { role: TalentRole; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {role === "translator" ? (
        <>
          <path d="M4 5h11v8H9l-4 3v-3H4z" />
          <path d="M15 9h5v8h-1v3l-4-3h-4v-2" />
        </>
      ) : (
        <>
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </>
      )}
    </svg>
  );
}

/** Four rounded squares, for the "All" tab. */
export function AllIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.8" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" />
    </svg>
  );
}

/** Provider portrait; falls back to the initials tile if there is no photo or it fails to load. */
export function TalentAvatar({ p, size = 56 }: { p: Provider; size?: number }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // A server-rendered image can fail before React attaches onError: check once on mount.
  useEffect(() => {
    const el = img.current;
    if (el?.complete && !el.naturalWidth) setFailed(true);
  }, []);
  const photo = p.photo && !failed;
  return (
    <span className="tl-av" style={{ width: size, height: size, background: p.color, fontSize: size * 0.34 }} aria-hidden="true">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- small local file, sized by the tile
        <img ref={img} className="tl-av-img" src={p.photo} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : (
        <>
          <svg className="tl-av-bg" viewBox="0 0 56 56" width={size} height={size}>
            <path d="M0 44c10-6 18-8 28-6s18 2 28-4v22H0z" fill="#fff" opacity=".12" />
            <path d="M0 50c12-4 22-5 30-3s16 1 26-3v12H0z" fill="#fff" opacity=".12" />
          </svg>
          <b>{p.initials}</b>
        </>
      )}
      <i>
        <RoleIcon role={p.role} size={Math.max(10, size * 0.2)} />
      </i>
    </span>
  );
}

export function Stars({ value }: { value: number }) {
  const { lang } = useStore();
  return (
    <span className="tl-stars">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="#E2A93B" aria-hidden="true">
        <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
      </svg>
      {lang === "ar" ? arDigits(value.toFixed(1)) : value.toFixed(1)}
    </span>
  );
}

export function ProviderCard({ p }: { p: Provider }) {
  const { tr, lang } = useStore();
  return (
    <Link href={`/talent/${p.id}`} className="card tl-card">
      <TalentAvatar p={p} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="row between">
          <b className="tl-name">{tr(p.name)}</b>
          <Stars value={p.rating} />
        </div>
        <small className="muted">
          {tr(ROLE_LABEL[p.role])} · {p.languages.map((l) => tr(LANG_NAME[l])).join(lang === "ar" ? "، " : ", ")}
        </small>
        <div className="row between" style={{ marginTop: 6 }}>
          <span className="tl-price">
            {money(p.pricePerHour, lang)} <small>{tr(TALENT_T.perHour)}</small>
          </span>
          <IconChevron size={14} />
        </div>
      </div>
    </Link>
  );
}
