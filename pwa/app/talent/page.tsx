import type { Metadata } from "next";
import { TalentListView } from "@/components/views/TalentListView";

export const metadata: Metadata = { title: "Book a local" };

export default function TalentPage() {
  return <TalentListView />;
}
