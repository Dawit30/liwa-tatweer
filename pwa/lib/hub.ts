"use client";

/**
 * Hub staff data. Reads go through RLS ("hub staff: read …" policies); every
 * write is a SECURITY DEFINER function that checks hub_staff membership itself.
 */
import { supabase } from "./supabase/client";
import type { Enums } from "./supabase/types";

const SELECT =
  "id, ref, status, payment_method, payment_status, pickup_time, created_at, collected_at, total_amount, contact_name, contact_phone, notes, farm_id, farms(name, slug), order_items(quantity, unit_price, products(name, unit))";

export interface HubOrder {
  id: string;
  ref: string | null;
  status: Enums<"order_status">;
  payment_method: Enums<"payment_method">;
  payment_status: Enums<"payment_status">;
  pickup_time: string | null;
  created_at: string;
  collected_at: string | null;
  total_amount: number;
  contact_name: string | null;
  contact_phone: string | null;
  notes: string | null;
  farm_id: string;
  farms: { name: string; slug: string | null } | null;
  order_items: { quantity: number; unit_price: number; products: { name: string; unit: string } | null }[];
}

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function isHubStaff(): Promise<boolean> {
  const { data, error } = await supabase().rpc("is_hub_staff");
  fail(error);
  return data === true;
}

/** UAE calendar day (offset 0 = today) as an ISO [start, end) range. */
export function uaeDay(offset: number): [string, string] {
  const gulf = new Date(Date.now() + 4 * 3600_000);
  const start = Date.UTC(gulf.getUTCFullYear(), gulf.getUTCMonth(), gulf.getUTCDate() + offset, -4);
  return [new Date(start).toISOString(), new Date(start + 86_400_000).toISOString()];
}

/** Orders picked up on a UAE day; orders without a slot count on the day they were placed. */
export async function ordersForDay(offset: number): Promise<HubOrder[]> {
  const [a, b] = uaeDay(offset);
  const { data, error } = await supabase()
    .from("orders")
    .select(SELECT)
    .or(`and(pickup_time.gte.${a},pickup_time.lt.${b}),and(pickup_time.is.null,created_at.gte.${a},created_at.lt.${b})`)
    .order("pickup_time", { ascending: true, nullsFirst: false });
  fail(error);
  return (data ?? []) as unknown as HubOrder[];
}

export async function ordersByRef(ref: string): Promise<HubOrder[]> {
  const { data, error } = await supabase().from("orders").select(SELECT).eq("ref", ref);
  fail(error);
  return (data ?? []) as unknown as HubOrder[];
}

export async function markReady(orderId: string) {
  fail((await supabase().rpc("hub_mark_ready", { p_order: orderId })).error);
}

export type HubPay = "card" | "nfc" | "cash";

/** Collects every open order behind a QR ref. NFC is a contactless card payment. */
export async function collect(ref: string, pay: HubPay) {
  fail((await supabase().rpc("hub_collect", { p_ref: ref, p_method: pay === "cash" ? "cash" : "card" })).error);
}

/** Still to pay at the desk: open orders not paid online. */
export const amountDue = (orders: HubOrder[]) =>
  orders
    .filter((o) => o.status !== "cancelled" && o.status !== "completed" && o.payment_method !== "online" && o.payment_status !== "paid")
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

/** The order ids in the pickup QR code look like LW-2612-0381. */
export const REF = /\bLW-\d{4}-\d{4}\b/i;
