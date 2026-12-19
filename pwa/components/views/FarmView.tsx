"use client";

import { getFarm, productsOfFarm } from "@/lib/data";
import { num } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { COVER_BG_BIG, FarmCover, FarmGlyph, IconCalendar, IconCheck, IconPin, IconShare } from "@/components/Art";
import { Photo, ProductCard, TopBar } from "@/components/ui";

export function FarmView({ id }: { id: string }) {
  const farm = getFarm(id)!;
  const { t, tr, lang, follows, toggleFollow, showToast, hydrated } = useStore();
  const following = hydrated && follows.includes(farm.id);
  const other = lang === "en" ? farm.name.ar : farm.name.en;

  const share = async () => {
    const url = window.location.href;
    const data = { title: `${farm.name.en} · Hayyak`, text: `${tr(farm.name)} · ${tr(farm.speciality)}`, url };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
    } catch (e) {
      // The visitor closed the share sheet: nothing to do.
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(t("linkCopied"));
    } catch {
      showToast(t("shareFailed"));
    }
  };

  return (
    <main className="page">
      <TopBar title={t("farm")} back="/farms" />
      <div className="cover" style={{ background: COVER_BG_BIG[farm.cover] }}>
        <Photo src={farm.image} alt={tr(farm.name)} fallback={<FarmCover cover={farm.cover} big />} />
      </div>
      <div className="avatar">
        <FarmGlyph cover={farm.cover} />
      </div>
      <div className="farm-head">
        <div className="row between wrap">
          <h2>{tr(farm.name)}</h2>
          <span className={`muted${lang === "en" ? " ar" : ""}`} style={{ fontSize: 15 }}>
            {other}
          </span>
        </div>
        <div className="meta">
          <IconPin />
          {tr(farm.town)}
          {farm.distanceKm > 0 && (
            <>
              {" · "}
              <b style={{ color: "var(--olive)" }}>
                {num(farm.distanceKm, lang)} {t("kmFromLiwa")}
              </b>
            </>
          )}
        </div>
        <div className="row wrap" style={{ marginTop: 14 }}>
          <span className="chip">
            <IconCheck />
            {t("visited")}
          </span>
          <span className="chip terra">
            <IconCalendar />
            {t("harvestShown")}
          </span>
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button className={following ? "btn ghost" : "btn"} style={{ flex: 1 }} onClick={() => toggleFollow(farm.id)} aria-pressed={following}>
            {following ? t("following") : t("follow")}
          </button>
          <button className="btn ghost" style={{ flex: "0 0 auto" }} onClick={share}>
            <IconShare />
            {t("share")}
          </button>
        </div>
      </div>

      <div className="pad sec" style={{ marginTop: 20 }}>
        <div className="card story">
          <div className="row" style={{ marginBottom: 10 }}>
            <div className="farmer-av">{farm.farmer.initials}</div>
            <div>
              <b style={{ fontSize: 14 }}>{t("meetFarmer")}</b>
              <div className="muted" style={{ fontSize: 12 }}>
                {tr(farm.farmer.name)} · {tr(farm.farmer.role)}
              </div>
            </div>
          </div>
          {farm.story.en && <p>{tr(farm.story)}</p>}
        </div>

        <div className="sec" style={{ marginTop: 18 }}>
          <b className="label">{t("knownFor")}</b>
          <div className="row wrap known" style={{ marginTop: 8 }}>
            {farm.knownFor.map((k) => (
              <span key={k.en}>{tr(k)}</span>
            ))}
          </div>
        </div>

        <div className="sec" style={{ marginBottom: 34 }}>
          <h3>{t("fromFarm")}</h3>
          <div className="grid">
            {productsOfFarm(farm.id).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
