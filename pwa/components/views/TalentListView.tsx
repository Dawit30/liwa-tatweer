"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { num } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useTalentBookings } from "@/lib/useTalentBookings";
import { LANG_NAME, TALENT_T, providers, type LangCode, type TalentRole } from "@/lib/talent";
import { EmptyState, LangToggle, SampleTag, BackButton } from "@/components/ui";
import { AllIcon, ProviderCard, RoleIcon } from "@/components/talent/TalentUi";

type RoleFilter = "all" | TalentRole;
const PRICES = [100, 200, 300];
const LANGS = [...new Set(providers.flatMap((p) => p.languages))] as LangCode[];

export function TalentListView() {
  const { tr, lang } = useStore();
  const { bookings, ready } = useTalentBookings();
  const [role, setRole] = useState<RoleFilter>("all");
  const [language, setLanguage] = useState<LangCode | "">("");
  const [maxPrice, setMaxPrice] = useState(0);

  const results = useMemo(
    () =>
      providers
        .filter((p) => (role === "all" || p.role === role) && (!language || p.languages.includes(language)) && (!maxPrice || p.pricePerHour <= maxPrice))
        .sort((a, b) => b.rating - a.rating),
    [role, language, maxPrice],
  );

  const clear = () => {
    setRole("all");
    setLanguage("");
    setMaxPrice(0);
  };

  const roles: { id: RoleFilter; label: string }[] = [
    { id: "all", label: tr(TALENT_T.all) },
    { id: "translator", label: tr(TALENT_T.translators) },
    { id: "photographer", label: tr(TALENT_T.photographers) },
  ];
  const open = ready ? bookings.filter((b) => b.status === "pending" || b.status === "accepted").length : 0;

  return (
    <main className="page">
      <div className="topbar">
        <BackButton fallback="/" />
        <h1 className="ptitle">{tr(TALENT_T.title)}</h1>
        <div className="row">
          <SampleTag />
          <LangToggle />
        </div>
      </div>

      <p className="tl-intro muted">{tr(TALENT_T.intro)}</p>

      <div className="pad" style={{ marginTop: 10 }}>
        <Link href="/talent/bookings" className="btn ghost sm full">
          {tr(TALENT_T.myBookings)}
          {open > 0 && ` (${num(open, lang)})`}
        </Link>
      </div>

      <div className="filters tl-tabs" role="group" aria-label={tr(TALENT_T.title)}>
        {roles.map((r) => (
          <button key={r.id} className={role === r.id ? "on" : ""} aria-pressed={role === r.id} onClick={() => setRole(r.id)}>
            {r.id === "all" ? <AllIcon size={15} /> : <RoleIcon role={r.id} size={15} color="currentColor" />}
            {r.label}
          </button>
        ))}
      </div>

      <div className="tl-selects">
        <select aria-label={tr(TALENT_T.language)} value={language} onChange={(e) => setLanguage(e.target.value as LangCode | "")}>
          <option value="">{tr(TALENT_T.anyLanguage)}</option>
          {LANGS.map((l) => (
            <option key={l} value={l}>
              {tr(LANG_NAME[l])}
            </option>
          ))}
        </select>
        <select aria-label={tr(TALENT_T.maxPrice)} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))}>
          <option value={0}>{tr(TALENT_T.anyPrice)}</option>
          {PRICES.map((v) => (
            <option key={v} value={v}>
              ≤ {lang === "ar" ? `${num(v, lang)} درهم` : `AED ${v}`} {tr(TALENT_T.perHour)}
            </option>
          ))}
        </select>
      </div>

      {results.length ? (
        <div className="tl-list">
          {results.map((p) => (
            <ProviderCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <EmptyState title={tr(TALENT_T.none)} text={tr(TALENT_T.noneP)}>
          <button className="btn" onClick={clear}>
            {tr(TALENT_T.clear)}
          </button>
        </EmptyState>
      )}
    </main>
  );
}
