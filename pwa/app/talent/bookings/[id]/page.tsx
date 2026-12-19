import type { Metadata } from "next";
import { TalentBookingView } from "@/components/views/TalentBookingView";

export const metadata: Metadata = { title: "Booking" };

// Bookings live in this device's storage, so the page reads the id from the address on the client.
export default function TalentBookingPage() {
  return <TalentBookingView />;
}
