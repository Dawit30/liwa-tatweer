"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { bundle, getFarm, getProduct, maxQty, unitPrice, type Product } from "@/lib/data";
import { money, num } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { FarmGlyph, IconChevron, ProductArt, Use } from "@/components/Art";
import { Photo, Stepper, TopBar } from "@/components/ui";

const isKg = (p: Product) => p.unit.en === "kg";

export function ProductView({ id }: { id: string }) {
  const product = getProduct(id)!;
  const farm = getFarm(product.farmId)!;
  const router = useRouter();
  const { t, tr, lang, cart, hydrated, setLine, setBundleQty } = useStore();

  const inCart = cart.lines.find((l) => l.productId === product.id)?.qty ?? 0;
  const [qty, setQty] = useState(1);
  const [box, setBox] = useState(false);

  // Start from what is already in the order, once saved state has loaded.
  useEffect(() => {
    if (!hydrated) return;
    if (inCart) setQty(inCart);
    setBox(cart.bundleQty > 0);
  }, [hydrated, product.id]);

  const max = maxQty(product);
  const unit = unitPrice(product, qty);
  const total = qty * unit + (box ? bundle.price : 0);
  const qtyLabel = isKg(product) ? `${num(qty, lang)} ${tr(product.unit)}` : num(qty, lang);
  const other = lang === "en" ? product.name.ar : product.name.en;

  const add = () => {
    setLine(product.id, qty);
    setBundleQty(box ? Math.max(1, cart.bundleQty) : 0);
    router.push("/checkout");
  };

  return (
    <main className="page">
      <TopBar title={t("product")} back={`/farms/${farm.id}`} />
      <div className="pimg" style={{ background: `radial-gradient(circle at 50% 60%, #F8EEDD 0%, ${product.tint} 45%, #EAD5B1 100%)` }}>
        <svg className="bgpalms" viewBox="0 0 358 250" width="100%" height="250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <svg x="-10" y="20" width="110" height="190"><use href="#palm" /></svg>
          <svg x="270" y="40" width="100" height="170"><use href="#palm" /></svg>
        </svg>
        <Photo
          src={product.image}
          alt={tr(product.name)}
          fallback={
            <div style={{ position: "relative" }}>
              <ProductArt art={product.art} width={230} height={172} />
            </div>
          }
        />
      </div>

      <div className="pad" style={{ marginTop: 18 }}>
        <div className="pname">
          <div>
            <h2>{tr(product.name)}</h2>
            <span className={`alt${lang === "en" ? " ar" : ""}`} dir={lang === "en" ? "rtl" : "ltr"}>
              {other}
            </span>
          </div>
          <div className="price">
            {money(product.price, lang)}
            <small>
              {t("per")} {tr(product.unit)}
            </small>
          </div>
        </div>
        <p className="pdesc">{tr(product.description)}</p>

        <div className="row wrap" style={{ marginTop: 14 }}>
          <span className="chip">
            {isKg(product) ? `${num(product.available, lang)} ${tr(product.unit)} ${t("available")}` : `${num(product.available, lang)} ${t("available")}`}
          </span>
          <span className="chip terra">{tr(product.harvested)}</span>
          {product.availableNow ? (
            <span className="now-dot" style={{ marginTop: 0 }}>{t("readyNow")}</span>
          ) : (
            product.readyFrom && <span className="chip" style={{ background: "#FFF4D6", color: "#8A6510" }}>{tr(product.readyFrom)}</span>
          )}
        </div>

        <div className="sec" style={{ marginTop: 20 }}>
          <b className="label">{t("freshness")}</b>
          <div className="card fresh" style={{ marginTop: 8 }}>{tr(product.freshness)}</div>
        </div>

        {product.tiers && (
          <div className="sec" style={{ marginTop: 20 }}>
            <b className="label">{t("bulkPrices")}</b>
            <div className="tiers" style={{ marginTop: 8 }}>
              {product.tiers.map((tier) => (
                <div key={tier.min} className={`tier${unit === tier.price ? " on" : ""}`}>
                  <small>
                    {tier.max ? `${num(tier.min, lang)}–${num(tier.max, lang)}` : `${num(tier.min, lang)}+`} {tr(product.unit)}
                  </small>
                  <b>{money(tier.price, lang)}</b>
                  <small>/{tr(product.unit)}</small>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card sec" style={{ marginTop: 16 }}>
          <Link href={`/farms/${farm.id}`} className="mini">
            <div className="av">
              <FarmGlyph cover={farm.cover} size={22} />
            </div>
            <div style={{ flex: 1 }}>
              <b style={{ fontSize: 14 }}>{tr(farm.name)}</b>
              <div className="muted" style={{ fontSize: 12 }}>
                {tr(farm.town)}
                {farm.distanceKm > 0 && ` · ${num(farm.distanceKm, lang)} ${t("kmFromLiwa")}`}
              </div>
            </div>
            <IconChevron />
          </Link>
        </div>

        <div className="box sec" style={{ marginTop: 16 }}>
          <div className="boxart">
            <Use id="basket" width={50} height={44} />
          </div>
          <div style={{ flex: 1 }}>
            <span className="eyebrow" style={{ fontSize: 9.5 }}>
              {t("bundleSuggestion")}
            </span>
            <h4>{tr(bundle.name)}</h4>
            <p>{tr(bundle.description)}</p>
            <div className="row between">
              <b style={{ fontSize: 14 }}>{money(bundle.price, lang)}</b>
              <button className={`addbox${box ? " on" : ""}`} onClick={() => setBox(!box)} aria-pressed={box}>
                {box ? t("boxAdded") : t("addBox")}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky-foot" style={{ marginTop: 8 }}>
        <div className="buybar">
          <Stepper value={qty} min={1} max={max} onChange={setQty} label={qtyLabel} />
          <button className="btn" style={{ flex: 1 }} onClick={add}>
            {hydrated && inCart ? t("updateOrder") : t("addToOrder")} · {money(total, lang)}
          </button>
        </div>
        {qty >= max && (
          <p className="hint">
            {t("maxReached")}: {num(max, lang)}
          </p>
        )}
      </div>
    </main>
  );
}
