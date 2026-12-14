import type { Metadata } from "next";
import { HubView } from "@/components/views/HubView";

export const metadata: Metadata = { title: "Hub dashboard" };

/** Pickup hub staff only: is_hub_staff() decides, the page shows a notice to anyone else. */
export default function HubPage() {
  return <HubView />;
}
