"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { Use } from "@/components/Art";
import { EmptyState } from "@/components/ui";

// Served by the service worker when a page isn't cached and there's no connection.
export default function OfflinePage() {
  const { t } = useStore();
  return (
    <main className="page" style={{ paddingTop: 40 }}>
      <EmptyState title={t("offlineTitle")} text={t("offlineP")} art={<Use id="palm" width={44} height={56} style={{ color: "#9DB58A" }} />}>
        <div className="row">
          <button className="btn" onClick={() => window.location.reload()}>
            {t("tryAgain")}
          </button>
          <Link href="/" className="btn ghost">
            {t("goHome")}
          </Link>
        </div>
      </EmptyState>
    </main>
  );
}
