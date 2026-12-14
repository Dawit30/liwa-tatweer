"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState, type CSSProperties } from "react";
import { bundle, getFarm, getSlot, hub } from "@/lib/data";
import { money, num, type DictKey } from "@/lib/i18n";
import { STATUS_COUNT, useStore } from "@/lib/store";
import { IconCheck, IconHome, Use } from "@/components/Art";
import { CartButton, EmptyState, SampleTag } from "@/components/ui";

const STEPS: DictKey[] = ["stPlaced", "stConfirmed", "stReady", "stCollected"];

function QrCode({ value }: { value: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toString(value, { type: "svg", errorCorrectionLevel: "M", margin: 2, color: { dark: "#2C3520", light: "#FFFFFF" } })
      .then((s) => live && setSvg(s))
      .catch(() => live && setSvg(""));
    return () => {
      live = false;
    };
  }, [value]);
  return <div className="qrcode" role="img" aria-label={`QR code ${value}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function OrderView() {
  const pathname = usePathname() || "";
  const id = decodeURIComponent(pathname.split("/")[2] ?? "");
  const { t, tr, lang, orders, hydrated, advanceOrder } = useStore();
  const order = orders.find((o) => o.id === id);

  const topbar = (
    <div className="topbar">
      <Link href="/" className="icon-btn" aria-label={t("navHome")}>
        <IconHome size={18} />
      </Link>
      <h4>{t("orderConfirmed")}</h4>
      <div className="row" style={{ gap: 8 }}>
        <SampleTag />
        <CartButton />
      </div>
    </div>
  );

  if (!hydrated) return <main className="page">{topbar}</main>;

  if (!order)
    return (
      <main className="page">
        {topbar}
        <EmptyState title={t("orderNotFound")} text={t("orderNotFoundP")} art={<Use id="basket" width={60} height={54} />}>
          <Link href="/orders" className="btn">
            {t("seeOrders")}
          </Link>
        </EmptyState>
      </main>
    );

  const slot = getSlot(order.slotId);
  const done = order.status >= STATUS_COUNT - 1;
  const payLabel = order.payment === "online" ? t("paidOnline") : done ? t("paidHub") : t("toPayHub");
  const payStyle: CSSProperties | undefined = order.payment === "hub" && !done ? { background: "var(--terra2)", color: "var(--terra)" } : undefined;
  // Steps up to the current status are done; the next one is in progress.
  const progress = `${(Math.min(order.status + 1, STATUS_COUNT - 1) / (STATUS_COUNT - 1)) * 75}%`;

  return (
    <main className="page">
      {topbar}
      <div className="pad" style={{ textAlign: "center", paddingTop: 6 }}>
        <div className="okc">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12l5 5 9-10" />
          </svg>
        </div>
        <h2 style={{ fontSize: 25 }}>{done ? t("allDone") : t("orderPlaced")}</h2>
        <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
          {t("showCode")}
        </p>
      </div>

      <div className="pad" style={{ marginTop: 16 }}>
        <div className="card qrbox">
          <QrCode value={order.id} />
          <div className="oid">{order.id}</div>
          <div className="muted" style={{ fontSize: 12 }}>
            {t("orderId")}
          </div>
        </div>

        <div className="card" style={{ marginTop: 14, padding: "4px 16px" }}>
          <div className="drow">
            <span>{t("pickup")}</span>
            <b>
              {tr(hub.name)}
              <br />
              <small className="muted" style={{ fontWeight: 500 }}>
                {tr(hub.area)}
              </small>
            </b>
          </div>
          <div className="drow">
            <span>{t("time")}</span>
            <b>{slot ? `${tr(slot.day)}, ${tr(slot.time)}` : "—"}</b>
          </div>
          <div className="drow">
            <span>{t("total")}</span>
            <b>{money(order.total, lang)}</b>
          </div>
          <div className="drow" style={{ alignItems: "center" }}>
            <span>{t("payment")}</span>
            <span className="chip" style={payStyle}>
              {payLabel}
            </span>
          </div>
        </div>

        <div className="card" style={{ marginTop: 14, padding: "16px 10px 14px" }}>
          <b className="label" style={{ paddingInlineStart: 6 }}>
            {t("orderStatus")}
          </b>
          <div className="track" style={{ marginTop: 14, ["--p" as string]: progress } as CSSProperties}>
            {STEPS.map((key, i) => {
              const cls = i <= order.status ? "tk done" : i === order.status + 1 ? "tk now" : "tk";
              return (
                <div key={key} className={cls}>
                  <i>{cls === "tk done" && <IconCheck size={12} color="#fff" />}</i>
                  {t(key)}
                </div>
              );
            })}
          </div>
          <div style={{ padding: "16px 6px 0" }}>
            <button className="btn ghost full sm" onClick={() => advanceOrder(order.id)} disabled={done}>
              {done ? t("allDone") : t("simulateNext")}
            </button>
            <p className="demo-note">{t("demoOnly")}</p>
          </div>
        </div>

        <div className="card" style={{ marginTop: 14, padding: "4px 16px" }}>
          <div className="drow" style={{ paddingTop: 12 }}>
            <b className="label">{t("items")}</b>
          </div>
          {order.lines.map((l) => (
            <div className="drow" key={l.productId}>
              <span style={{ color: "var(--olive)" }}>
                <Link href={`/products/${l.productId}`} style={{ fontWeight: 600 }}>
                  {tr(l.name)}
                </Link>
                <small className="muted" style={{ display: "block", fontSize: 12 }}>
                  {num(l.qty, lang)} × {money(l.unitPrice, lang)} / {tr(l.unit)} · {getFarm(l.farmId) ? tr(getFarm(l.farmId)!.name) : ""}
                </small>
              </span>
              <b>{money(l.total, lang)}</b>
            </div>
          ))}
          {order.bundleQty > 0 && (
            <div className="drow">
              <span style={{ color: "var(--olive)", fontWeight: 600 }}>
                {tr(bundle.name)}
                <small className="muted" style={{ display: "block", fontSize: 12, fontWeight: 400 }}>
                  {num(order.bundleQty, lang)} × {money(order.bundlePrice, lang)}
                </small>
              </span>
              <b>{money(order.bundleQty * order.bundlePrice, lang)}</b>
            </div>
          )}
        </div>

        <Link href="/farms" className="btn full" style={{ margin: "18px 0 30px" }}>
          {t("keepShopping")}
        </Link>
      </div>
    </main>
  );
}
