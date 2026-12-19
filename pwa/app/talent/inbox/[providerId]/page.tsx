import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProvider } from "@/lib/talent";
import { TalentInboxView } from "@/components/views/TalentInboxView";

export const metadata: Metadata = { title: "Booking requests", robots: { index: false } };

export default async function TalentInboxPage({ params }: { params: Promise<{ providerId: string }> }) {
  const { providerId } = await params;
  if (!getProvider(providerId)) notFound();
  return <TalentInboxView id={providerId} />;
}
