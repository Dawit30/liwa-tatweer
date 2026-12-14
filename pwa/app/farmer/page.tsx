import type { Metadata } from "next";
import { FarmerEntryView } from "@/components/views/FarmerEntryView";

export const metadata: Metadata = { title: "For farmers" };

export default function FarmerPage() {
  // Telegram usernames: 5–32 letters, digits or underscores.
  const bot = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "");
  const botUrl = bot && /^\w{5,32}$/.test(bot) ? `https://t.me/${bot}` : null;
  return <FarmerEntryView botUrl={botUrl} />;
}
