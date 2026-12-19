import { supabaseServer } from "@/lib/supabase/server";
import { talentDbReady, talentTable, type TalentRow } from "@/lib/talentServer";

/** The signed-in visitor's own talent bookings: read their statuses, or cancel one. */
async function visitor() {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub as string | undefined;
}

export async function GET(req: Request) {
  if (!talentDbReady()) return Response.json({ live: false, bookings: [] });
  const userId = await visitor();
  if (!userId) return new Response("Unauthorized", { status: 401 });
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((s) => /^TL-\d{4}-\d{4}$/.test(s)).slice(0, 50);
  if (!ids.length) return Response.json({ live: true, bookings: [] });
  const { data, error } = await talentTable().select("id, status").eq("user_id", userId).in("id", ids);
  if (error) return new Response("Error", { status: 500 });
  return Response.json({ live: true, bookings: data as Pick<TalentRow, "id" | "status">[] });
}

export async function POST(req: Request) {
  if (!talentDbReady()) return new Response(null, { status: 204 });
  const userId = await visitor();
  if (!userId) return new Response("Unauthorized", { status: 401 });
  const { id } = ((await req.json().catch(() => null)) ?? {}) as { id?: unknown };
  if (typeof id !== "string") return new Response("Bad id", { status: 400 });
  const { error } = await talentTable()
    .update({ status: "cancelled", updated_at: new Date().toISOString() } as never)
    .eq("id", id)
    .eq("user_id", userId)
    .in("status", ["pending", "accepted"]);
  return new Response(null, { status: error ? 500 : 204 });
}
