"use client";

import Link from "next/link";
import { rememberRole } from "@/lib/role";
import { useStore } from "@/lib/store";
import { Use } from "@/components/Art";
import { BackButton, LangToggle } from "@/components/ui";

/** Farmers never sign in to the app: everything happens in the Telegram bot. */
export function FarmerEntryView({ botUrl }: { botUrl: string | null }) {
  const { t } = useStore();
  return (
    <main className="page entry">
      <div className="topbar">
        <BackButton fallback="/welcome" />
        <h4>{t("startFarmer")}</h4>
        <LangToggle />
      </div>
      <div className="empty">
        <div className="empty-art"><Use id="palm" width={44} height={56} style={{ color: "var(--green)" }} /></div>
        <h3>{t("farmerTitle")}</h3>
        <p className="muted">{t("farmerExplain")}</p>
        <p className="muted" style={{ marginTop: -6 }}>{t("farmerNoLogin")}</p>
        {botUrl ? (
          <a className="btn full" href={botUrl} target="_blank" rel="noopener noreferrer">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M21.4 4.2 2.9 11.4c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.8-1.4-1.4zM9 14.6l8.6-5.4c.4-.3.8-.1.5.2l-7.1 6.4-.3 3.2z" />
            </svg>
            {t("openBot")}
          </a>
        ) : (
          <p className="err">{t("botMissing")}</p>
        )}
        <Link href="/auth" className="linkish" style={{ marginTop: 14 }} onClick={() => rememberRole("visitor")}>
          {t("imVisitor")}
        </Link>
      </div>
    </main>
  );
}
