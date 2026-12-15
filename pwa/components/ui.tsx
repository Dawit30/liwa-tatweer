"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { getFarm, type Farm, type Product } from "@/lib/data";
import { money, num } from "@/lib/i18n";
import { canGoBack } from "@/lib/nav";
import { cartCount, useStore } from "@/lib/store";
import { COVER_BG, FarmCover, IconBack, IconCart, ProductArt } from "./Art";

export function SampleTag() {
  const { t } = useStore();
  return <span className="tag">{t("sampleData")}</span>;
}

export function CartButton() {
  const { cart, t, hydrated } = useStore();
  const count = hydrated ? cartCount(cart) : 0;
  return (
    <Link href="/checkout" className="icon-btn cart-btn" aria-label={`${t("cart")}${count ? ` (${count})` : ""}`}>
      <IconCart />
      {count > 0 && <span className="badge">{count}</span>}
    </Link>
  );
}

/** Back goes to the previous page when there is one in this tab, otherwise to `fallback`. */
export function BackButton({ fallback = "/" }: { fallback?: string }) {
  const router = useRouter();
  const { t } = useStore();
  return (
    <button
      className="icon-btn"
      aria-label={t("back")}
      onClick={() => {
        if (canGoBack()) router.back();
        else router.push(fallback);
      }}
    >
      <IconBack />
    </button>
  );
}

export function TopBar({ title, back, left }: { title: string; back?: string; left?: ReactNode }) {
  return (
    <div className="topbar">
      {left ?? <BackButton fallback={back} />}
      <h4>{title}</h4>
      <div className="row" style={{ gap: 8 }}>
        <SampleTag />
        <CartButton />
      </div>
    </div>
  );
}

export function LangToggle() {
  const { lang, setLang } = useStore();
  return (
    <div className="lang" role="group" aria-label="Language">
      <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")} aria-pressed={lang === "en"}>
        EN
      </button>
      <button className={`ar ${lang === "ar" ? "on" : ""}`} onClick={() => setLang("ar")} aria-pressed={lang === "ar"} lang="ar">
        ع
      </button>
    </div>
  );
}

/** A photo filling its (positioned) box; shows `fallback` if there is none or it fails to load. */
export function Photo({ src, alt, fallback }: { src?: string; alt: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) return fallback;
  // eslint-disable-next-line @next/next/no-img-element -- photos come from farmers' uploads on other hosts
  return <img className="photo" src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(src)} />;
}

export function FarmCard({ farm, wide = false }: { farm: Farm; wide?: boolean }) {
  const { tr, t, lang } = useStore();
  return (
    <Link href={`/farms/${farm.id}`} className={`card fcard${wide ? " wide" : ""}`}>
      <div className="cv" style={{ background: COVER_BG[farm.cover] }}>
        <Photo src={farm.image} alt={tr(farm.name)} fallback={<FarmCover cover={farm.cover} />} />
        {farm.distanceKm > 0 && (
          <span className="dist">
            {num(farm.distanceKm, lang)} {t("kmFromLiwa")}
          </span>
        )}
      </div>
      <div className="bd">
        <h4>{tr(farm.name)}</h4>
        <p className="muted" style={{ fontSize: 12.5 }}>
          {tr(farm.town)}
          {farm.speciality.en && <> · {tr(farm.speciality)}</>}
        </p>
      </div>
    </Link>
  );
}

export function ProductCard({ product, showFarm = false }: { product: Product; showFarm?: boolean }) {
  const { tr, lang } = useStore();
  const farm = getFarm(product.farmId);
  // Show the "other" language as the subtitle, like the prototype's bilingual cards.
  const other = lang === "en" ? product.name.ar : product.name.en;
  return (
    <Link href={`/products/${product.id}`} className="card pcard">
      <div className="im" style={{ background: product.tint }}>
        <Photo src={product.image} alt={tr(product.name)} fallback={<ProductArt art={product.art} width={96} height={72} />} />
      </div>
      <div className="bd">
        <b>{tr(product.name)}</b>
        <span className={lang === "en" ? "ar" : ""}>{other}</span>
        {showFarm && farm && <span className="pfarm">{tr(farm.name)}</span>}
        <div className="pr">
          {money(product.price, lang)} / {tr(product.unit)}
        </div>
      </div>
    </Link>
  );
}

export function Stepper({
  value,
  min,
  max,
  onChange,
  label,
  small = false,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
  small?: boolean;
}) {
  const { t } = useStore();
  return (
    <div className={`stepper${small ? " sm" : ""}`}>
      <button onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={t("less")}>
        −
      </button>
      <span aria-live="polite">{label}</span>
      <button onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={t("more")}>
        +
      </button>
    </div>
  );
}

export function EmptyState({ title, text, children, art }: { title: string; text: string; children?: ReactNode; art?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-art">{art}</div>
      <h3>{title}</h3>
      <p className="muted">{text}</p>
      {children}
    </div>
  );
}
