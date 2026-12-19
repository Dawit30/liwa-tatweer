"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AbdullahGreeter } from "@/components/Abdullah";
import { rememberRole } from "@/lib/role";
import { useStore } from "@/lib/store";
import { HeroScene, IconChevron, Use } from "@/components/Art";
import { LangToggle, Photo } from "@/components/ui";
import { HERO_PHOTO, commonsPhoto } from "@/lib/data";

/** First screen for signed-out people: Visitor (app account) or Farmer (opens the Telegram bot directly; farmers have no app login). */
export function WelcomeView() {
  const router = useRouter();
  const { t } = useStore();
  const [pick, setPick] = useState(false);
  const start = () => {
    rememberRole("visitor");
    router.push("/auth");
  };

  return (
    <main className="page entry">
      <header className="hbar">
        <span className="logo">
          <Use id="palm" width={26} height={30} style={{ color: "var(--green)" }} />
          HAYYAK
        </span>
        <LangToggle />
      </header>
      <div className="entry-art hero-photo"><Photo src={commonsPhoto(HERO_PHOTO, 900)} alt="" fallback={<HeroScene />} /></div>
      <h1 className="entry-title">{t("welcomeTag")}</h1>
      <AbdullahGreeter
        id="welcome"
        clip="welcome"
        text={{
          en: "Hi, I'm Abdullah. Welcome to Liwa! Are you visiting the festival, or are you a farmer? Pick one below.",
          ar: "أهلاً، أنا عبدالله. مرحباً بك في ليوا! هل أنت زائر للمهرجان، أم مزارع؟ اختر من الأسفل.",
        }}
        onSpoken={() => setPick(true)}
      />
      <div className={`roles${pick ? " abd-pick" : ""}`}>
        <button className="role-card" onClick={start}>
          <span className="role-ic"><Use id="basket" width={34} height={30} /></span>
          <span className="role-txt">
            <b>{t("startVisitor")}</b>
            <small>{t("startVisitorP")}</small>
          </span>
          <IconChevron size={18} color="currentColor" />
        </button>
        <a className="role-card farmer" href={process.env.NEXT_PUBLIC_TELEGRAM_BOT_URL} target="_blank" rel="noopener noreferrer">
          <span className="role-ic"><Use id="palm" width={26} height={32} style={{ color: "#F2E8D8" }} /></span>
          <span className="role-txt">
            <b>{t("startFarmer")}</b>
            <small>{t("startFarmerP")}</small>
          </span>
          <IconChevron size={18} color="currentColor" />
        </a>
      </div>
    </main>
  );
}
