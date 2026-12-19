import type { Metadata } from "next";
import { TalentBookingsView } from "@/components/views/TalentBookingsView";

export const metadata: Metadata = { title: "My bookings" };

export default function TalentBookingsPage() {
  return <TalentBookingsView />;
}
