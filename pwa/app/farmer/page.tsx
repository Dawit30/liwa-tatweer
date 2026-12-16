import type { Metadata } from "next";
import { FarmerEntryView } from "@/components/views/FarmerEntryView";

export const metadata: Metadata = { title: "For farmers" };

export default function FarmerPage() {
  return <FarmerEntryView botUrl={process.env.NEXT_PUBLIC_TELEGRAM_BOT_URL ?? null} />;
}
