"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { bundle, farms, getProduct, hub, maxQty, timeSlots, unitPrice } from "@/lib/data";
import { money, num } from "@/lib/i18n";
import { cartLineTotal, cartTotal, isUaeMobile, useStore, type PaymentMethod } from "@/lib/store";
import { HubMap, IconCardPay, IconCash, IconNfc, IconTrash, Use } from "@/components/Art";
import { EmptyState, Stepper, TopBar } from "@/components/ui";

export function CheckoutView() {
  const router = useRouter();
  const { t, tr, lang, cart, hydrated, contact, setLine, removeLine, setBundleQty, placeOrder, showToast } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [slotId, setSlotId] = useState(timeSlots[0].id);
  const [payment, setPayment] = useState<PaymentMethod>("online");
  const [showErrors, setShowErrors] = useState(false);
  const [placing, setPlacing] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  // Prefill from the last order on this device.
  useEffect(() => {
    if (!hydrated) return;
    setName((n) => n || contact.name);
    setPhone((p) => p || contact.phone);
  }, [hydrated, contact]);

  const nameOk = name.trim().replace(/\s+/g, " ").length >= 2;
  const phoneOk = isUaeMobile(phone);
  const total = cartTotal(cart);
  const empty = cart.lines.length === 0 && cart.bundleQty === 0;

  const submit = async () => {
    if (!nameOk || !phoneOk) {
      setShowErrors(true);
      (nameOk ? phoneRef : nameRef).current?.focus();
      return;
    }
    setPlacing(true);
    try {
      const order = await placeOrder({ name, phone, slotId, payment });
      router.replace(`/orders/${order.id}`);
    } catch {
      setPlacing(false);
      showToast(t("syncErr"));
    }
  };

  if (!hydrated) return <main className="page"><TopBar title={t("checkout")} back="/farms" /></main>;

  // While placing, the cart empties just before the redirect: keep the form up meanwhile.
  if (empty && !placing)
    return (
      <main className="page">
        <TopBar title={t("checkout")} back="/farms" />
        <EmptyState title={t("emptyCart")} text={t("emptyCartP")} art={<Use id="basket" width={60} height={54} />}>
          <Link href="/farms" className="btn">
            {t("exploreFarms")}
          </Link>
        </EmptyState>
      </main>
    );

  const groups = farms
    .map((f) => ({ farm: f, lines: cart.lines.filter((l) => getProduct(l.productId)?.farmId === f.id) }))
    .filter((g) => g.lines.length > 0);

  return (
    <main className="page">
      <TopBar title={t("checkout")} back="/farms" />
      <div className="pad">
        <b className="label">{t("yourOrder")}</b>
        <div className="card" style={{ marginTop: 8 }}>
          {groups.map(({ farm, lines }) => (
            <div className="grp" key={farm.id}>
              <div className="grp-h">
                <span className="dot" />
                <Link href={`/farms/${farm.id}`}>{tr(farm.name)}</Link> <small>· {tr(farm.town)}</small>
              </div>
              {lines.map((l) => {
                const p = getProduct(l.productId)!;
                const up = unitPrice(p, l.qty);
                return (
                  <div className="cline" key={l.productId}>
                    <div className="top">
                      <Link href={`/products/${p.id}`}>{tr(p.name)}</Link>
                      <b>{money(cartLineTotal(l), lang)}</b>
                    </div>
                    <div className="sub2">
                      {num(l.qty, lang)} × {money(up, lang)} / {tr(p.unit)}
                      {up < p.price && <span style={{ color: "var(--green)", fontWeight: 600 }}> · {t("bulkPrices")}</span>}
                    </div>
                    <div className="ctl">
                      <Stepper small value={l.qty} min={1} max={maxQty(p)} onChange={(v) => setLine(p.id, v)} label={num(l.qty, lang)} />
                      <button className="rm" onClick={() => removeLine(p.id)}>
                        <IconTrash size={14} />
                        {t("remove")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          {cart.bundleQty > 0 && (
            <div className="grp">
              <div className="grp-h">
                <span className="dot terra" />
                {tr(bundle.name)} <small>· {num(bundle.farmIds.length, lang)} {t("farmsCount")}</small>
              </div>
              <div className="cline">
                <div className="top">
                  <span>{bundle.contents.map(tr).join(" · ")}</span>
                  <b>{money(bundle.price * cart.bundleQty, lang)}</b>
                </div>
                <div className="ctl">
                  <Stepper small value={cart.bundleQty} min={1} max={3} onChange={setBundleQty} label={num(cart.bundleQty, lang)} />
                  <button className="rm" onClick={() => setBundleQty(0)}>
                    <IconTrash size={14} />
                    {t("remove")}
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="li" style={{ padding: "12px 16px 0" }}>
            <span>{t("hubPickup")}</span>
            <b style={{ color: "var(--green)" }}>{t("free")}</b>
          </div>
          <div className="total">
            <span className="muted">{t("total")}</span>
            <b>{money(total, lang)}</b>
          </div>
        </div>

        <div className="sec" style={{ marginTop: 22 }}>
          <b className="label">{t("yourDetails")}</b>
          <div style={{ marginTop: 10 }}>
            <label className="f" htmlFor="name">{t("name")}</label>
            <input
              id="name"
              ref={nameRef}
              className={`inp${showErrors && !nameOk ? " bad" : ""}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mariam K."
              autoComplete="name"
              aria-invalid={showErrors && !nameOk}
              aria-describedby="name-err"
            />
            {showErrors && !nameOk && <p className="err" id="name-err">{t("nameErr")}</p>}
          </div>
          <div style={{ marginTop: 10 }}>
            <label className="f" htmlFor="phone">{t("mobile")}</label>
            <input
              id="phone"
              ref={phoneRef}
              type="tel"
              inputMode="tel"
              className={`inp${showErrors && !phoneOk ? " bad" : ""}`}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+971 50 123 4567"
              autoComplete="tel"
              aria-invalid={showErrors && !phoneOk}
              aria-describedby="phone-err"
            />
            {showErrors && !phoneOk && <p className="err" id="phone-err">{t("mobileErr")}</p>}
          </div>
        </div>

        <div className="sec" style={{ marginTop: 22 }}>
          <b className="label">{t("pickup")}</b>
          <div className="card hub" style={{ marginTop: 8 }}>
            <div className="mp"><HubMap /></div>
            <div style={{ flex: 1 }}>
              <b style={{ fontSize: 14 }}>{tr(hub.name)}</b>
              <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.4 }}>
                {tr(hub.area)} · {tr(hub.note)}
                <br />
                {tr(hub.hours)}
              </div>
              <span className="chip" style={{ marginTop: 6, padding: "4px 9px", fontSize: 11 }}>{t("freePickup")}</span>
            </div>
          </div>
          <label className="f" style={{ marginTop: 14 }}>{t("pickupTime")}</label>
          <div className="slots" role="radiogroup" aria-label={t("pickupTime")}>
            {timeSlots.map((s) => (
              <button key={s.id} className={`slot${slotId === s.id ? " on" : ""}`} onClick={() => setSlotId(s.id)} role="radio" aria-checked={slotId === s.id}>
                {tr(s.day)}
                <small>{tr(s.time)}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="sec" style={{ marginTop: 22 }}>
          <b className="label">{t("payment")}</b>
          <div style={{ marginTop: 8 }} role="radiogroup" aria-label={t("payment")}>
            <button className={`pay${payment === "online" ? " on" : ""}`} onClick={() => setPayment("online")} role="radio" aria-checked={payment === "online"}>
              <span className="radio" />
              <div style={{ flex: 1 }}>
                <div className="row">
                  <b>{t("payOnline")}</b>
                  <span className="tag test">{t("testMode")}</span>
                </div>
                <small>{t("payOnlineP")}</small>
              </div>
            </button>
            <button className={`pay${payment === "hub" ? " on" : ""}`} onClick={() => setPayment("hub")} role="radio" aria-checked={payment === "hub"}>
              <span className="radio" />
              <div style={{ flex: 1 }}>
                <b>{t("payHub")}</b>
                <small>{t("payHubP")}</small>
                <div className="payicons">
                  <span><IconCardPay />{t("card")}</span>
                  <span><IconNfc />{t("nfc")}</span>
                  <span><IconCash />{t("cash")}</span>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="sticky-foot">
        {showErrors && (!nameOk || !phoneOk) && <p className="err" style={{ textAlign: "center", marginBottom: 8 }}>{t("fixErrors")}</p>}
        <button className="btn full" onClick={submit} disabled={placing} aria-busy={placing}>
          {placing ? t("pleaseWait") : `${t("placeOrder")} · ${money(total, lang)}`}
        </button>
      </div>
    </main>
  );
}
