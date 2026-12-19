"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState, type CSSProperties } from "react";
import { bundle, getFarm, getSlot, hub, slotWindow } from "@/lib/data";
import { MAP_T } from "@/lib/festivalMap";
import { getOrderStatuses, type OrderStatus } from "@/lib/db";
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

const STEP_OF: Record<Exclude<OrderStatus, "cancelled">, number> = { pending: 0, confirmed: 1, ready: 2, completed: 3 };

/** Status of the farm orders saved in the database for this ref, or null if there are none (e.g. Camp Box only). */
function useLiveStatus(ref: string | undefined) {
  const [live, setLive] = useState<{ step: number; cancelled: "none" | "some" | "all"; paid: boolean } | null>(null);
  useEffect(() => {
    if (!ref) return;
    let alive = true;
    const load = () =>
      getOrderStatuses(ref)
        .then((rows) => {
          if (!alive || !rows.length) return;
          const open = rows.filter((r) => r.status !== "cancelled");
          setLive({
            step: open.length ? Math.min(...open.map((r) => STEP_OF[r.status as keyof typeof STEP_OF])) : 0,
            cancelled: open.length === rows.length ? "none" : open.length ? "some" : "all",
            paid: open.length > 0 && open.every((r) => r.payment_status === "paid"),
          });
        })
        .catch(() => {}); // offline or signed out: keep the saved copy
    load();
    window.addEventListener("focus", load);
    return () => {
      alive = false;
      window.removeEventListener("focus", load);
    };
  }, [ref]);
  return live;
}

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Downloads a one-event .ics file; phones offer to add it to the calendar. */
function downloadIcs(ref: string, title: string, place: string, start: Date, end: Date) {
  const esc = (v: string) => v.replace(/[\\;,]/g, (c) => `\\${c}`);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hayyak//Pickup//EN",
    "BEGIN:VEVENT",
    `UID:${ref}@liwa`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${esc(`${title} ${ref}`)}`,
    `LOCATION:${esc(place)}`,
    `DESCRIPTION:${esc(`${ref} · ${location.origin}/orders/${ref}`)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `liwa-${ref}.ics` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function OrderView() {
  const pathname = usePathname() || "";
  const id = decodeURIComponent(pathname.split("/")[2] ?? "");
  const { t, tr, lang, orders, hydrated, advanceOrder } = useStore();
  const order = orders.find((o) => o.id === id);
  const live = useLiveStatus(order?.id);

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
  const window_ = slotWindow(order.slotId, new Date(order.createdAt));
  // The database wins when it has this order; the saved copy (and the demo button) covers the rest.
  const status = live ? live.step : order.status;
  const cancelled = live?.cancelled === "all";
  const done = !cancelled && status >= STATUS_COUNT - 1;
  const payLabel = order.payment === "online" ? t("paidOnline") : done || live?.paid ? t("paidHub") : t("toPayHub");
  const payStyle: CSSProperties | undefined = order.payment === "hub" && !done ? { background: "var(--terra2)", color: "var(--terra)" } : undefined;
  // Steps up to the current status are done; the next one is in progress.
  const progress = `${(Math.min(status + 1, STATUS_COUNT - 1) / (STATUS_COUNT - 1)) * 75}%`;

  return (
    <main className="page">
      {topbar}
      <div className="pad" style={{ textAlign: "center", paddingTop: 6 }}>
        <div className="okc">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12l5 5 9-10" />
          </svg>
        </div>
        <h2 style={{ fontSize: 25 }}>{cancelled ? t("orderCancelled") : done ? t("allDone") : t("orderPlaced")}</h2>
        <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
          {cancelled ? t("orderCancelledP") : live?.cancelled === "some" ? t("partCancelled") : t("showCode")}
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
            <b>
              {slot ? `${tr(slot.day)}, ${tr(slot.time)}` : "—"}
              {window_ && (
                <small className="muted" style={{ display: "block", fontWeight: 500 }}>
                  {window_.start.toLocaleDateString(lang === "ar" ? "ar-AE" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Dubai" })}
                </small>
              )}
            </b>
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

        {!cancelled && (
          <div className="row" style={{ gap: 10, marginTop: 12 }}>
            {window_ && !done && (
              <button
                className="btn ghost sm"
                style={{ flex: 1 }}
                onClick={() => downloadIcs(order.id, t("calTitle"), `${hub.name.en}, ${hub.mapsQuery}`, window_.start, window_.end)}
              >
                {t("addCalendar")}
              </button>
            )}
            <Link className="btn ghost sm" style={{ flex: 1 }} href="/map?to=hub">
              {tr(MAP_T.navTo)}
            </Link>
          </div>
        )}

        <div className="card" style={{ marginTop: 14, padding: "16px 10px 14px" }}>
          <b className="label" style={{ paddingInlineStart: 6 }}>
            {t("orderStatus")}
          </b>
          <div className="track" style={{ marginTop: 14, ["--p" as string]: progress } as CSSProperties}>
            {STEPS.map((key, i) => {
              const cls = cancelled ? "tk" : i <= status ? "tk done" : i === status + 1 ? "tk now" : "tk";
              return (
                <div key={key} className={cls}>
                  <i>{cls === "tk done" && <IconCheck size={12} color="#fff" />}</i>
                  {t(key)}
                </div>
              );
            })}
          </div>
          {live ? (
            <p className="demo-note" style={{ padding: "12px 6px 0" }}>
              {t("liveStatus")}
            </p>
          ) : (
            <div style={{ padding: "16px 6px 0" }}>
              <button className="btn ghost full sm" onClick={() => advanceOrder(order.id)} disabled={done}>
                {done ? t("allDone") : t("simulateNext")}
              </button>
              <p className="demo-note">{t("demoOnly")}</p>
            </div>
          )}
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
