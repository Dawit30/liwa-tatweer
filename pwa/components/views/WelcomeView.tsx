"use client";

import { useRouter } from "next/navigation";
import { rememberRole, type Role } from "@/lib/role";
import { useStore } from "@/lib/store";
import { HeroScene, IconChevron, Use } from "@/components/Art";
import { LangToggle } from "@/components/ui";

/** First screen for signed-out people: pick Visitor (app account) or Farmer (Telegram bot). */
export function WelcomeView() {
  const router = useRouter();
  const { t } = useStore();
  const go = (role: Role, href: string) => {
    rememberRole(role);
    router.push(href);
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
      <div className="entry-art"><HeroScene /></div>
      <h1 className="entry-title">{t("welcomeTag")}</h1>
      <div className="roles">
        <button className="role-card" onClick={() => go("visitor", "/auth")}>
          <span className="role-ic"><Use id="basket" width={34} height={30} /></span>
          <span className="role-txt">
            <b>{t("startVisitor")}</b>
            <small>{t("startVisitorP")}</small>
          </span>
          <IconChevron size={18} color="currentColor" />
        </button>
        <button className="role-card farmer" onClick={() => go("farmer", "/farmer")}>
          <span className="role-ic"><Use id="palm" width={26} height={32} style={{ color: "#F2E8D8" }} /></span>
          <span className="role-txt">
            <b>{t("startFarmer")}</b>
            <small>{t("startFarmerP")}</small>
          </span>
          <IconChevron size={18} color="currentColor" />
        </button>
      </div>
    </main>
  );
}
