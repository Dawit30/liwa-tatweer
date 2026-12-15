/**
 * Order alerts for farmers (FEATURES.md 2.7): each farm order is sent to its
 * farmer's Telegram once, with Confirm / Can't fulfil buttons, and /orders
 * lists what to bring to the hub. Service role only.
 */
import { supabaseAdmin } from "@/lib/supabase/admin";
import { esc, send, type Keyboard } from "./api";
import { copy, UNIT_LABEL, type BotLang } from "./copy";

const db = supabaseAdmin;
const ITEMS = "quantity, unit_price, products(name, name_ar, unit)";

type Item = { quantity: number; unit_price: number; products: { name: string; name_ar: string | null; unit: string } | null };

const itemLine = (it: Item, l: BotLang) => {
  const p = it.products;
  const unit = p ? (UNIT_LABEL[p.unit]?.[l] ?? p.unit) : "";
  const name = p ? (l === "ar" ? (p.name_ar ?? p.name) : p.name) : "—";
  return `• ${Number(it.quantity)} ${esc(unit)} ${esc(name)}`;
};

const hubTime = (iso: string, l: BotLang) =>
  new Date(iso).toLocaleString(l === "ar" ? "ar-AE" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Dubai",
  });

/**
 * Sends the not-yet-notified orders behind a checkout ref to their farmers.
 * The caller must already have checked that `orderIds` belong to the visitor.
 * Returns how many alerts went out.
 */
export async function notifyFarmers(orderIds: string[]) {
  if (!orderIds.length) return 0;
  // Claim first, so two requests for the same checkout can't both send.
  const { data: claimed, error } = await db()
    .from("orders")
    .update({ farmer_notified_at: new Date().toISOString() })
    .in("id", orderIds)
    .is("farmer_notified_at", null)
    .select(`id, ref, total_amount, payment_method, pickup_time, contact_name, notes, farms(name, farmers(telegram_chat_id, language)), order_items(${ITEMS})`);
  if (error) throw error;

  let sent = 0;
  for (const o of claimed ?? []) {
    const farmer = o.farms?.farmers;
    const chatId = farmer?.telegram_chat_id;
    if (!chatId) continue; // farmer not on Telegram yet: the hub dashboard still shows the order
    const l: BotLang = farmer.language === "en" ? "en" : "ar";
    const t = copy[l];
    // Drop-off one hour before the visitor's pickup window opens.
    const dropBy = o.pickup_time ? new Date(Date.parse(o.pickup_time) - 3600_000).toISOString() : null;
    const text = [
      `${t.newOrder} · <code>${esc(o.ref ?? o.id.slice(0, 8))}</code>`,
      ...(o.contact_name ? [`<b>${t.customer}:</b> ${esc(o.contact_name)}`] : []),
      "",
      `<b>${t.toPrepare}:</b>`,
      ...(o.order_items as Item[]).map((it) => itemLine(it, l)),
      "",
      `<b>${t.amount}:</b> ${Number(o.total_amount)} AED · ${o.payment_method === "online" ? t.paidOnline : t.payAtHub}`,
      dropBy ? t.dropBy(hubTime(dropBy, l)) : t.noSlot,
      ...(o.notes ? [`<b>${t.note}:</b> ${esc(o.notes)}`] : []),
    ].join("\n");
    const keyboard: Keyboard = [[
      { text: t.confirmBtn, callback_data: `o:ok:${o.id}` },
      { text: t.rejectBtn, callback_data: `o:no:${o.id}` },
    ]];
    try {
      await send(chatId, text, keyboard);
      sent++;
    } catch (err) {
      console.error("order alert", o.id, err);
      await db().from("orders").update({ farmer_notified_at: null }).eq("id", o.id); // let a retry send it
    }
  }
  return sent;
}

/** Confirm / Can't fulfil from the alert. Only the farmer who owns the order's farm can answer, and only once. */
export async function answerOrder(farmerId: string | null, orderId: string, ok: boolean, l: BotLang) {
  const t = copy[l];
  if (!farmerId || !/^[0-9a-f-]{36}$/i.test(orderId)) return t.orderGone;
  const { data: o } = await db()
    .from("orders")
    .select("id, visitor_id, status, payment_status, farms!inner(farmer_id)")
    .eq("id", orderId)
    .eq("farms.farmer_id", farmerId)
    .maybeSingle();
  if (!o || o.status !== "pending") return t.orderGone;

  const patch = ok
    ? { status: "confirmed" as const }
    : { status: "cancelled" as const, ...(o.payment_status === "paid" && { payment_status: "refunded" as const }) };
  const { data: changed } = await db().from("orders").update(patch).eq("id", o.id).eq("status", "pending").select("id");
  if (!changed?.length) return t.orderGone;

  // The visitor sees the new status on the order page; this also leaves a notification for them.
  const { data: visitor } = await db().from("profiles").select("preferred_language").eq("id", o.visitor_id).maybeSingle();
  const vt = copy[visitor?.preferred_language === "ar" ? "ar" : "en"];
  await db().from("notifications").insert({ recipient_type: "visitor", recipient_id: o.visitor_id, title: ok ? vt.visitorOk : vt.visitorNo });
  return ok ? t.confirmed : t.rejected;
}

/** /orders: one consolidated list of what to bring, from pending and confirmed orders picked up today or tomorrow. */
export async function bringList(farmerId: string | null, l: BotLang) {
  const t = copy[l];
  if (!farmerId) return t.bringNone;
  const gulf = new Date(Date.now() + 4 * 3600_000);
  const from = new Date(Date.UTC(gulf.getUTCFullYear(), gulf.getUTCMonth(), gulf.getUTCDate(), -4));
  const to = new Date(from.getTime() + 2 * 86_400_000);
  const { data } = await db()
    .from("orders")
    .select(`id, farms!inner(farmer_id), order_items(${ITEMS})`)
    .eq("farms.farmer_id", farmerId)
    .in("status", ["pending", "confirmed"])
    .or(`pickup_time.is.null,and(pickup_time.gte.${from.toISOString()},pickup_time.lt.${to.toISOString()})`);
  if (!data?.length) return t.bringNone;

  const sum = new Map<string, Item>();
  for (const o of data)
    for (const it of o.order_items as Item[]) {
      const key = `${it.products?.name}|${it.products?.unit}`;
      const row = sum.get(key);
      sum.set(key, row ? { ...row, quantity: Number(row.quantity) + Number(it.quantity) } : { ...it, quantity: Number(it.quantity) });
    }
  return [t.bringTitle, t.ordersCount(data.length), "", ...[...sum.values()].map((it) => itemLine(it, l))].join("\n");
}
