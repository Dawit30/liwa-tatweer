"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { money, num, type DictKey } from "@/lib/i18n";
import { amountDue, collect, isHubStaff, markReady, ordersByRef, ordersForDay, REF, type HubOrder, type HubPay } from "@/lib/hub";
import type { Enums } from "@/lib/supabase/types";
import { useStore } from "@/lib/store";
import { QrScanner } from "@/components/QrScanner";
import { EmptyState, LangToggle, TopBar } from "@/components/ui";

type Tab = "orders" | "receive" | "summary";

const STATUS: Record<Enums<"order_status">, { key: DictKey; cls: string }> = {
  pending: { key: "sPending", cls: "st" },
  confirmed: { key: "sConfirmed", cls: "st" },
  ready: { key: "sReady", cls: "st ok" },
  completed: { key: "sCompleted", cls: "st done" },
  cancelled: { key: "sCancelled", cls: "st off" },
};
const PAY: Record<Enums<"payment_status">, DictKey> = { unpaid: "unpaid", paid: "paid", refunded: "refunded" };

const round = (n: number) => Math.round(n * 100) / 100;
const time = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dubai" }) : "—";

/** Group by farm, keeping first-seen order. */
function byFarm(orders: HubOrder[]) {
  const groups = new Map<string, { name: string; orders: HubOrder[] }>();
  for (const o of orders) {
    const g = groups.get(o.farm_id) ?? { name: o.farms?.name ?? "—", orders: [] };
    g.orders.push(o);
    groups.set(o.farm_id, g);
  }
  return [...groups.entries()];
}

/** Sum quantities per product name + unit. */
function totals(orders: HubOrder[]) {
  const m = new Map<string, { name: string; unit: string; qty: number; amount: number }>();
  for (const o of orders)
    for (const it of o.order_items) {
      const name = it.products?.name ?? "—";
      const unit = it.products?.unit ?? "";
      const row = m.get(name + unit) ?? { name, unit, qty: 0, amount: 0 };
      row.qty = round(row.qty + Number(it.quantity));
      row.amount = round(row.amount + Number(it.quantity) * Number(it.unit_price));
      m.set(name + unit, row);
    }
  return [...m.values()];
}

export function HubView() {
  const { t, lang, showToast } = useStore();
  const [staff, setStaff] = useState<boolean | null>(null);
  const [day, setDay] = useState(0);
  const [tab, setTab] = useState<Tab>("orders");
  const [query, setQuery] = useState("");
  const [orders, setOrders] = useState<HubOrder[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [desk, setDesk] = useState<string | null>(null); // ref open at the pickup desk, "" = scanner only

  useEffect(() => {
    isHubStaff()
      .then(setStaff)
      .catch(() => setStaff(false));
  }, []);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setOrders(await ordersForDay(day));
    } catch {
      setFailed(true);
    }
  }, [day]);

  useEffect(() => {
    if (!staff) return;
    setOrders(null);
    load();
    const id = setInterval(load, 30_000); // farmers confirm from Telegram meanwhile
    return () => clearInterval(id);
  }, [staff, load]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s+/g, "");
    if (!orders || !q) return orders ?? [];
    return orders.filter((o) => o.ref?.toLowerCase().includes(q) || o.contact_phone?.replace(/\s+/g, "").includes(q));
  }, [orders, query]);

  if (staff === null) return <main className="page hub" />;
  if (!staff)
    return (
      <main className="page hub">
        <TopBar title={t("hubDash")} back="/profile" />
        <EmptyState title={t("hubNotStaff")} text={t("hubNotStaffP")} />
      </main>
    );

  async function ready(o: HubOrder) {
    try {
      await markReady(o.id);
      await load();
    } catch (e) {
      showToast((e as Error).message);
    }
  }

  return (
    <main className="page hub">
      <TopBar title={t("hubDash")} back="/profile" />
      <div className="pad">
        <div className="row between hub-bar">
          <div className="filters" style={{ padding: 0 }}>
            {[0, 1].map((d) => (
              <button key={d} className={day === d ? "on" : ""} onClick={() => setDay(d)}>
                {t(d ? "tomorrow" : "today")}
              </button>
            ))}
          </div>
          <div className="row">
            <LangToggle />
            <button className="btn sm" onClick={() => setDesk("")}>
              {t("hubScan")}
            </button>
          </div>
        </div>

        <div className="search" style={{ margin: "12px 0" }}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("hubSearch")} aria-label={t("hubSearch")} inputMode="search" />
        </div>

        <div className="filters" style={{ padding: "0 0 12px" }} role="tablist">
          {(["orders", "receive", "summary"] as Tab[]).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
              {t(k === "orders" ? "hubOrders" : k === "receive" ? "hubReceive" : "hubSummary")}
            </button>
          ))}
        </div>

        {failed ? (
          <EmptyState title={t("hubLoadErr")} text="">
            <button className="btn" onClick={load}>
              {t("retry")}
            </button>
          </EmptyState>
        ) : !orders ? (
          <p className="muted">…</p>
        ) : !shown.length ? (
          <EmptyState title={t("hubNoOrders")} text="" />
        ) : tab === "orders" ? (
          byFarm(shown).map(([id, g]) => (
            <section key={id} className="card hub-farm">
              <h3>{g.name}</h3>
              {g.orders.map((o) => (
                <div key={o.id} className="hub-order">
                  <div className="row between">
                    <b className="ltr">{o.ref ?? o.id.slice(0, 8)}</b>
                    <span className={STATUS[o.status].cls}>{t(STATUS[o.status].key)}</span>
                  </div>
                  <div className="muted hub-meta">
                    {time(o.pickup_time)} · {o.contact_name ?? "—"} · <span className="ltr">{o.contact_phone ?? ""}</span>
                  </div>
                  <div className="hub-items">
                    {o.order_items.map((it, i) => (
                      <span key={i}>
                        {num(Number(it.quantity), lang)} {it.products?.unit} {it.products?.name}
                      </span>
                    ))}
                    {o.notes && <span className="muted">{o.notes}</span>}
                  </div>
                  <div className="row between">
                    <span className="muted" style={{ fontSize: 12.5 }}>
                      {money(round(Number(o.total_amount)), lang)} · {o.payment_method === "online" ? t("hubPaidOnline") : t(PAY[o.payment_status])}
                    </span>
                    <div className="row">
                      {(o.status === "pending" || o.status === "confirmed") && (
                        <button className="btn ghost sm" onClick={() => ready(o)}>
                          {t("markReady")}
                        </button>
                      )}
                      {o.ref && o.status !== "cancelled" && (
                        <button className="btn green sm" onClick={() => setDesk(o.ref)}>
                          {t("pickupDesk")}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </section>
          ))
        ) : tab === "receive" ? (
          byFarm(shown.filter((o) => o.status === "pending" || o.status === "confirmed")).map(([id, g]) => (
            <section key={id} className="card hub-farm">
              <h3>{g.name}</h3>
              {totals(g.orders).map((r) => (
                <div key={r.name + r.unit} className="drow">
                  <span>{r.name}</span>
                  <b>
                    {num(r.qty, lang)} {r.unit}
                  </b>
                </div>
              ))}
            </section>
          ))
        ) : (
          <>
            {byFarm(shown.filter((o) => o.status === "completed")).map(([id, g]) => {
              const rows = totals(g.orders);
              const owed = round(rows.reduce((s, r) => s + r.amount, 0));
              return (
                <section key={id} className="card hub-farm">
                  <div className="row between">
                    <h3>{g.name}</h3>
                    <span className="chip terra">{t("hubManualPayout")}</span>
                  </div>
                  {rows.map((r) => (
                    <div key={r.name + r.unit} className="drow">
                      <span>
                        {num(r.qty, lang)} {r.unit} {r.name}
                      </span>
                      <b>{money(r.amount, lang)}</b>
                    </div>
                  ))}
                  <div className="drow">
                    <span>{t("hubOwed")}</span>
                    <b>{money(owed, lang)}</b>
                  </div>
                </section>
              );
            })}
            <p className="demo-note">{t("hubSummaryNote")}</p>
          </>
        )}
        {tab === "receive" && orders && !shown.some((o) => o.status === "pending" || o.status === "confirmed") && shown.length > 0 && (
          <p className="muted">{t("hubNothing")}</p>
        )}
      </div>

      {desk !== null && (
        <PickupDesk
          initialRef={desk}
          onClose={() => {
            setDesk(null);
            load();
          }}
        />
      )}
    </main>
  );
}

/** Scan or type a code, check it, take payment and hand over. */
function PickupDesk({ initialRef, onClose }: { initialRef: string; onClose: () => void }) {
  const { t, lang } = useStore();
  const [ref, setRef] = useState(initialRef);
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<HubOrder[] | null>(null);
  const [noCamera, setNoCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const open = useCallback(async (code: string) => {
    const m = REF.exec(code);
    if (!m) return setError(t("hubNotFound"));
    const r = m[0].toUpperCase();
    setRef(r);
    setError("");
    setDone(false);
    try {
      const rows = await ordersByRef(r);
      setFound(rows);
      if (!rows.length) setError(t("hubNotFound"));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [t]);

  useEffect(() => {
    if (initialRef) open(initialRef);
  }, [initialRef, open]);

  const collectedAt = found?.find((o) => o.status === "completed")?.collected_at;
  const live = found?.filter((o) => o.status !== "cancelled") ?? [];
  const due = found ? round(amountDue(found)) : 0;
  const notReady = live.some((o) => o.status === "pending" || o.status === "confirmed");

  async function handOver(pay: HubPay) {
    setBusy(true);
    setError("");
    try {
      await collect(ref, pay);
      setDone(true);
      setFound(await ordersByRef(ref));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sheet-bg" role="dialog" aria-modal="true" aria-label={t("pickupDesk")} onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h3>{t("pickupDesk")}</h3>
          <button className="btn ghost sm" onClick={onClose}>
            {t("close")}
          </button>
        </div>

        {!found && (
          <>
            <p className="muted" style={{ fontSize: 13 }}>
              {noCamera ? t("hubNoCamera") : t("hubScanHelp")}
            </p>
            {!noCamera && <QrScanner onCode={open} onError={() => setNoCamera(true)} />}
            <form
              className="row"
              style={{ marginTop: 10 }}
              onSubmit={(e) => {
                e.preventDefault();
                open(typed);
              }}
            >
              <input className="inp ltr" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="LW-2612-0381" aria-label={t("orderId")} />
              <button className="btn sm" type="submit">
                {t("hubFind")}
              </button>
            </form>
          </>
        )}

        {error && <p className="err">{error}</p>}

        {found && found.length > 0 && (
          <>
            <div className="oid ltr" style={{ margin: "10px 0" }}>
              {ref}
            </div>
            {collectedAt && !done && (
              <div className="hub-alert" role="alert">
                <b>{t("hubAlready")}</b>
                <p>
                  {t("hubAlreadyP")} {time(collectedAt)}.
                </p>
              </div>
            )}
            {found.map((o) => (
              <div key={o.id} className="drow" style={{ display: "block" }}>
                <div className="row between">
                  <b>{o.farms?.name}</b>
                  <span className={STATUS[o.status].cls}>{t(STATUS[o.status].key)}</span>
                </div>
                {o.order_items.map((it, i) => (
                  <div key={i} className="muted" style={{ fontSize: 13 }}>
                    {num(Number(it.quantity), lang)} {it.products?.unit} {it.products?.name}
                  </div>
                ))}
                {o.notes && <div className="muted" style={{ fontSize: 13 }}>{o.notes}</div>}
                {o.status === "cancelled" && <div className="err">{t("hubCancelledNote")}</div>}
              </div>
            ))}

            {done ? (
              <p className="chip" style={{ marginTop: 12 }}>
                {t("hubCollected")}
              </p>
            ) : (
              !collectedAt &&
              live.length > 0 && (
                <>
                  {notReady && <p className="err">{t("hubWait")}</p>}
                  <div className="drow">
                    <span>{t("hubAmountDue")}</span>
                    <b>{due > 0 ? money(due, lang) : t("hubPaidOnline")}</b>
                  </div>
                  {due > 0 ? (
                    <div className="hub-pay">
                      {(["card", "nfc", "cash"] as HubPay[]).map((p) => (
                        <button key={p} className="btn green" disabled={busy} onClick={() => handOver(p)}>
                          {t(p)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button className="btn green full" disabled={busy} onClick={() => handOver("card")}>
                      {t("hubCollect")}
                    </button>
                  )}
                </>
              )
            )}
            <button
              className="btn ghost full sm"
              style={{ marginTop: 10 }}
              onClick={() => {
                setFound(null);
                setTyped("");
                setError("");
              }}
            >
              {t("hubScan")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
