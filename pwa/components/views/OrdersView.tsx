"use client";

import Link from "next/link";
import { farms } from "@/lib/data";
import { money, num, type DictKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { FarmGlyph, IconChevron, Use } from "@/components/Art";
import { CartButton, EmptyState, SampleTag } from "@/components/ui";

const STATUS: DictKey[] = ["stPlaced", "stConfirmed", "stReady", "stCollected"];

export function OrdersView() {
  const { t, tr, lang, orders, follows, hydrated } = useStore();
  const followed = farms.filter((f) => follows.includes(f.id));
  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(lang === "ar" ? "ar-AE" : "en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <main className="page">
      <div className="topbar">
        <h1 className="ptitle">{t("myOrders")}</h1>
        <div className="row">
          <SampleTag />
          <CartButton />
        </div>
      </div>

      {!hydrated ? null : orders.length === 0 ? (
        <EmptyState title={t("noOrders")} text={t("noOrdersP")} art={<Use id="basket" width={60} height={54} />}>
          <Link href="/farms" className="btn">
            {t("exploreFarms")}
          </Link>
        </EmptyState>
      ) : (
        <div className="pad olist" style={{ marginTop: 6 }}>
          {orders.map((o) => {
            const count = o.lines.length + o.bundleQty;
            return (
              <Link key={o.id} href={`/orders/${o.id}`} className="card ocard">
                <div className="oic">
                  <Use id="basket" width={30} height={27} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row between">
                    <span className="oidsm">{o.id}</span>
                    <span className={`st s${o.status}`}>{t(STATUS[o.status])}</span>
                  </div>
                  <small>
                    {fmt(o.createdAt)} · {num(count, lang)} {t("items").toLowerCase()} · <b style={{ color: "var(--olive)" }}>{money(o.total, lang)}</b>
                  </small>
                </div>
                <IconChevron />
              </Link>
            );
          })}
        </div>
      )}

      {hydrated && (
        <section className="sec pad" style={{ marginBottom: 30 }}>
          <h3>{t("followedFarms")}</h3>
          {followed.length === 0 ? (
            <div className="card" style={{ padding: 16, fontSize: 13.5 }}>
              <p className="muted" style={{ marginBottom: 10 }}>{t("noFollows")}</p>
              <Link href="/farms" className="linkish">
                {t("exploreFarms")} <IconChevron size={14} color="currentColor" />
              </Link>
            </div>
          ) : (
            <div className="olist">
              {followed.map((f) => (
                <Link key={f.id} href={`/farms/${f.id}`} className="card mini">
                  <div className="av">
                    <FarmGlyph cover={f.cover} size={22} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: 14 }}>{tr(f.name)}</b>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {tr(f.town)} · {tr(f.speciality)}
                    </div>
                  </div>
                  <span className="linkish">{t("reorder")}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
