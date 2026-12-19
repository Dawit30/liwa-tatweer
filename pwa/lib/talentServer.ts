import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

/** Hayyak Talent server helpers: the bookings table (service role) and providers' secret inbox keys. */

export const TALENT_STATUSES = ["pending", "accepted", "declined", "completed", "cancelled"] as const;
export type TalentStatus = (typeof TALENT_STATUSES)[number];

export interface TalentRow {
  id: string;
  user_id: string;
  provider_id: string;
  day: string;
  start_time: string;
  hours: number;
  meet_at: string;
  visitor_name: string;
  visitor_phone: string;
  note: string;
  total: number;
  status: TalentStatus;
  created_at: string;
  updated_at: string;
}

/** False until SUPABASE_SECRET_KEY is set: the feature then stays device-only. */
export const talentDbReady = () => Boolean(process.env.SUPABASE_SECRET_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL);

let client: ReturnType<typeof createClient> | undefined;
export function talentTable() {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client.from("talent_bookings");
}

/** Secret used to sign inbox links: TALENT_INBOX_SECRET, else the service key. */
const secret = () => process.env.TALENT_INBOX_SECRET || process.env.SUPABASE_SECRET_KEY || "";

export const inboxKey = (providerId: string) => createHmac("sha256", secret()).update(`talent-inbox:${providerId}`).digest("hex").slice(0, 24);

export function inboxKeyOk(providerId: string, key: unknown) {
  if (!secret() || typeof key !== "string") return false;
  const a = Buffer.from(inboxKey(providerId));
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const inboxUrl = (origin: string, providerId: string) => `${origin}/talent/inbox/${providerId}?key=${inboxKey(providerId)}`;
