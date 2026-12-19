"use client";

import Link from "next/link";
import { FESTIVAL, HERO_PHOTO, commonsPhoto, farms, products } from "@/lib/data";
import { MAP_T } from "@/lib/festivalMap";
import { num } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { TALENT_T } from "@/lib/talent";
import { HeroScene, IconArrow, IconCalendarStrip, IconChevron, Use } from "@/components/Art";
import { AbdullahGreeter } from "@/components/Abdullah";
import { CartButton, FarmCard, LangToggle, Photo, ProductCard, SampleTag } from "@/components/ui";

export default function HomePage() {
  const { t, tr, lang } = useStore();
  const popular = products.filter((p) => p.popular);

  return (
    <main className="page">
      <header className="hbar">
        <Link href="/" className="logo" aria-label="Hayyak">
          <Use id="palm" width={26} height={30} style={{ color: "var(--green)" }} />
          HAYYAK
        </Link>
        <div className="row">
          <SampleTag />
          <LangToggle />
          <CartButton />
        </div>
      </header>

      <AbdullahGreeter
        id="home"
        clip="home"
        text={{
          en: "Welcome! Fresh dates, honey and more are below. Need directions? Open the map, and I'll guide you.",
          ar: "أهلاً بك! تجد التمور الطازجة والعسل وأكثر في الأسفل. تحتاج إلى الاتجاهات؟ افتح الخريطة وسأرشدك.",
        }}
      >
        <Link href="/map">{lang === "ar" ? "الخريطة" : "Map"}</Link>
      </AbdullahGreeter>

      <section className="hero">
        <div className="hero-txt">
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1>{t("heroTitle")}</h1>
          <div className="hero-ctas">
            <Link href="/farms" className="btn">
              {t("exploreFarms")}
              <IconArrow />
            </Link>
            <Link href="/farms?filter=now" className="btn ghost">
              {t("seeAvailable")}
            </Link>
          </div>
        </div>
        <div className="hero-photo">
          <Photo src={commonsPhoto(HERO_PHOTO, 900)} alt={t("eyebrow")} fallback={<HeroScene />} />
        </div>
      </section>

      <div className="strip">
        <IconCalendarStrip />
        <div style={{ flex: 1 }}>
          <b>{tr(FESTIVAL.dates)}</b>
          <small>
            {tr(FESTIVAL.name)} · {t("hubOpen")}
          </small>
        </div>
      </div>

      <Link href="/map" className="strip map-strip">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#F4EAD7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z" />
          <path d="M9 4v14M15 6v14" />
        </svg>
        <div style={{ flex: 1 }}>
          <b>{tr(MAP_T.title)}</b>
          <small>{tr(MAP_T.navHint)}</small>
        </div>
        <IconChevron size={16} color="#F4EAD7" />
      </Link>

      <Link href="/talent" className="strip" style={{ background: "var(--terra)" }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        <div style={{ flex: 1 }}>
          <b>{tr(TALENT_T.homeTitle)}</b>
          <small>{tr(TALENT_T.homeSub)}</small>
        </div>
        <IconChevron size={16} color="#fff" />
      </Link>

      <section className="sec">
        <h3 className="pad">{t("howItWorks")}</h3>
        <div className="steps">
          <div className="step">
            <div className="ic">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3E6B48" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 5h2l2 10h10l2-7H7" />
                <circle cx="10" cy="19" r="1.5" />
                <circle cx="17" cy="19" r="1.5" />
              </svg>
            </div>
            <div>
              <b><span>{num(1, lang)}</span>{t("step1")}</b>
              <p>{t("step1p")}</p>
            </div>
          </div>
          <div className="step">
            <div className="ic">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#BF6440" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 10l9-6 9 6v10H3z" />
                <path d="M9 20v-6h6v6" />
              </svg>
            </div>
            <div>
              <b><span>{num(2, lang)}</span>{t("step2")}</b>
              <p>{t("step2p")}</p>
            </div>
          </div>
          <div className="step">
            <div className="ic">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3E6B48" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
              </svg>
            </div>
            <div>
              <b><span>{num(3, lang)}</span>{t("step3")}</b>
              <p>{t("step3p")}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="pad row between" style={{ marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>{t("featuredFarms")}</h3>
          <Link href="/farms" className="linkish">
            {t("seeAll")} <IconChevron size={14} color="currentColor" />
          </Link>
        </div>
        <div className="hscroll">
          {farms.map((f) => (
            <FarmCard key={f.id} farm={f} />
          ))}
        </div>
      </section>

      <section className="sec pad">
        <h3>{t("popularProducts")}</h3>
        <div className="grid">
          {popular.map((p) => (
            <ProductCard key={p.id} product={p} showFarm />
          ))}
        </div>
      </section>

      <p className="tagline">
        {t("tagline1")}
        <br />
        {t("tagline2")}
      </p>
    </main>
  );
}
