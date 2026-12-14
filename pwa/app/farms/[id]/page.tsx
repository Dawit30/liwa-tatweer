import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { farms, getFarm } from "@/lib/data";
import { FarmView } from "@/components/views/FarmView";

export const dynamicParams = false;

export function generateStaticParams() {
  return farms.map((f) => ({ id: f.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const farm = getFarm((await params).id);
  return farm ? { title: farm.name.en, description: `${farm.speciality.en} from ${farm.town.en}, ${farm.distanceKm} km from Liwa.` } : {};
}

export default async function FarmPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getFarm(id)) notFound();
  return <FarmView id={id} />;
}
