import { getProvider } from "@/lib/talent";
import { inboxKeyOk, talentDbReady, talentTable, type TalentRow } from "@/lib/talentServer";

/** A provider's inbox, opened with their secret link: list requests, accept, decline or complete them. */
const NEXT: Record<string, string[]> = { accepted: ["pending"], declined: ["pending"], completed: ["accepted"] };

function guard(provider: unknown, key: unknown) {
  if (!talentDbReady()) return new Response("Not set up", { status: 503 });
  if (typeof provider !== "string" || !getProvider(provider) || !inboxKeyOk(provider, key)) return new Response("Forbidden", { status: 403 });
  return null;
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const provider = sp.get("provider");
  const denied = guard(provider, sp.get("key"));
  if (denied) return denied;
  const { data, error } = await talentTable()
    .select("id, day, start_time, hours, meet_at, visitor_name, visitor_phone, note, total, status, created_at")
    .eq("provider_id", provider!)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return new Response("Error", { status: 500 });
  return Response.json({ bookings: data as Omit<TalentRow, "user_id" | "provider_id" | "updated_at">[] });
}

export async function POST(req: Request) {
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const denied = guard(b.provider, b.key);
  if (denied) return denied;
  const status = typeof b.status === "string" ? b.status : "";
  if (typeof b.id !== "string" || !NEXT[status]) return new Response("Bad request", { status: 400 });
  const { data, error } = await talentTable()
    .update({ status, updated_at: new Date().toISOString() } as never)
    .eq("id", b.id)
    .eq("provider_id", b.provider as string)
    .in("status", NEXT[status])
    .select("id");
  if (error) return new Response("Error", { status: 500 });
  return new Response(null, { status: data?.length ? 204 : 409 });
}
