"use client";

import { useRouter } from "next/navigation";
import { rememberRole } from "@/lib/role";
import { useStore } from "@/lib/store";
import { HeroScene, IconChevron, Use } from "@/components/Art";
import { LangToggle, Photo } from "@/components/ui";
import { HERO_PHOTO, commonsPhoto } from "@/lib/data";

/** First screen for signed-out people: start as a visitor (app account). Farmers use the Telegram bot and have no app login. */
export function WelcomeView() {
  const router = useRouter();
  const { t } = useStore();
  const start = () => {
    rememberRole("visitor");
    router.push("/auth");
  };

  return (
    <main className="page entry">
      <header className="hbar">
        <span className="logo">
          <Use id="palm" width={26} height={30} style={{ color: "var(--green)" }} />
          LIWA
        </span>
        <LangToggle />
      </header>
      <div className="entry-art hero-photo"><Photo src={commonsPhoto(HERO_PHOTO, 900)} alt="" fallback={<HeroScene />} /></div>
      <h1 className="entry-title">{t("welcomeTag")}</h1>
      <div className="roles">
        <button className="role-card" onClick={start}>
          <span className="role-ic"><Use id="basket" width={34} height={30} /></span>
          <span className="role-txt">
            <b>{t("startVisitor")}</b>
            <small>{t("startVisitorP")}</small>
          </span>
          <IconChevron size={18} color="currentColor" />
        </button>
      </div>
    </main>
  );
}
