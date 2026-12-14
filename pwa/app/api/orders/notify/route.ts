import { after } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { notifyFarmers } from "@/lib/telegram/orders";

/**
 * Called by the app right after checkout. Reads the orders as the signed-in
 * visitor (RLS: own orders only), then alerts each farmer on Telegram.
 */
export async function POST(req: Request) {
  const { ref } = ((await req.json().catch(() => ({}))) ?? {}) as { ref?: unknown };
  if (typeof ref !== "string" || !/^LW-\d{4}-\d{4}$/.test(ref)) return new Response("Bad ref", { status: 400 });
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("orders").select("id").eq("ref", ref);
  if (error) return new Response("Error", { status: 500 });
  if (!data.length) return new Response("Not found", { status: 404 });
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.SUPABASE_SECRET_KEY) return new Response(null, { status: 204 });
  after(() => notifyFarmers(data.map((o) => o.id)).catch((err) => console.error("order alerts", ref, err)));
  return new Response(null, { status: 202 });
}
