import { after } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { handleUpdate, type Update } from "@/lib/telegram/bot";

export const maxDuration = 60;

const authorized = (got: string | null) => {
  const want = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!want || !got || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
};

/** Telegram webhook. Answers at once and does the work after the response, so slow AI calls never trigger a resend. */
export async function POST(req: Request) {
  if (!authorized(req.headers.get("x-telegram-bot-api-secret-token"))) return new Response("Forbidden", { status: 403 });
  const update = (await req.json().catch(() => null)) as Update | null;
  if (update?.update_id) {
    after(() =>
      handleUpdate(update).catch((err) => console.error("telegram update", update.update_id, err)),
    );
  }
  return new Response("ok");
}
