import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProvider, providers } from "@/lib/talent";
import { TalentProfileView } from "@/components/views/TalentProfileView";

export function generateStaticParams() {
  return providers.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = getProvider((await params).id);
  return p ? { title: `${p.name.en} · ${p.role === "translator" ? "Translator" : "Photographer"}` } : {};
}

export default async function TalentProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getProvider(id)) notFound();
  return <TalentProfileView id={id} />;
}
