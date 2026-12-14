"use client";

/**
 * Visitor data layer. Every call runs as the signed-in visitor, so Row Level
 * Security decides what it can read and write. The catalogue screens still use
 * lib/data.ts; the database mirrors it by slug (supabase/seed.sql).
 */
import type { Lang } from "./data";
import { supabase } from "./supabase/client";
import type { Enums, Tables } from "./supabase/types";

export type Profile = Pick<Tables<"profiles">, "full_name" | "phone" | "preferred_language">;

/** Unwraps a Supabase result that has data on success; throws on error. */
function check<T>({ data, error }: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}

/** For writes that return no rows. */
function ok({ error }: { error: { message: string } | null }) {
  if (error) throw new Error(error.message);
}

/* ---------- profile ---------- */

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase().from("profiles").select("full_name, phone, preferred_language").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateProfile(userId: string, patch: Partial<Profile> & { preferred_language?: Lang }) {
  ok(await supabase().from("profiles").update(patch).eq("id", userId));
}

/* ---------- favorites (followed farms, by slug) ---------- */

export async function getFollowedSlugs(): Promise<string[]> {
  const rows = check(await supabase().from("favorites").select("farms(slug)"));
  return rows.flatMap((r) => (r.farms?.slug ? [r.farms.slug] : []));
}

export async function setFollowed(userId: string, farmSlug: string, follow: boolean) {
  const farm = check(await supabase().from("farms").select("id").eq("slug", farmSlug).single());
  const favorites = supabase().from("favorites");
  ok(
    follow
      ? await favorites.upsert({ visitor_id: userId, farm_id: farm.id }, { ignoreDuplicates: true })
      : await favorites.delete().eq("visitor_id", userId).eq("farm_id", farm.id),
  );
}

/* ---------- orders ---------- */

export interface PlaceOrderInput {
  items: { product: string; quantity: number }[];
  payment: Enums<"payment_method">;
  pickup?: Date;
  notes?: string;
  /** Visitor-facing order id (LW-…), the value in the pickup QR code. */
  ref: string;
  name: string;
  phone: string;
}

/** Creates one pending order per farm in a single transaction; prices are set by the database. */
export async function placeOrder({ items, payment, pickup, notes, ref, name, phone }: PlaceOrderInput): Promise<string[]> {
  return check(
    await supabase().rpc("place_order", {
      p_items: items,
      p_payment: payment,
      p_pickup: pickup?.toISOString(),
      p_notes: notes,
      p_ref: ref,
      p_name: name,
      p_phone: phone,
    }),
  );
}

/** Visitors may only move their own pending order to cancelled (enforced by RLS). */
export async function cancelOrder(orderId: string) {
  const rows = check(await supabase().from("orders").update({ status: "cancelled" }).eq("id", orderId).select("id"));
  if (!rows.length) throw new Error("Only pending orders can be cancelled");
}

export type OrderStatus = Enums<"order_status">;

/** Live status of the farm orders behind one checkout ref (RLS: own orders only). */
export async function getOrderStatuses(ref: string): Promise<{ status: OrderStatus; payment_status: Enums<"payment_status"> }[]> {
  return check(await supabase().from("orders").select("status, payment_status").eq("ref", ref));
}
