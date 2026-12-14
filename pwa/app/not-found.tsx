"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { Use } from "@/components/Art";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  const { t } = useStore();
  return (
    <main className="page" style={{ paddingTop: 40 }}>
      <EmptyState title={t("notFound")} text={t("notFoundP")} art={<Use id="palm" width={44} height={56} style={{ color: "#9DB58A" }} />}>
        <div className="row">
          <Link href="/" className="btn">
            {t("goHome")}
          </Link>
          <Link href="/farms" className="btn ghost">
            {t("exploreFarms")}
          </Link>
        </div>
      </EmptyState>
    </main>
  );
}
