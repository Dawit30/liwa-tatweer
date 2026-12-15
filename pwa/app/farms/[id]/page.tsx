import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogueSync } from "@/components/CatalogueSync";
import { getCatalogue } from "@/lib/catalogue";
import { getFarm } from "@/lib/data";
import { FarmView } from "@/components/views/FarmView";

export const revalidate = 60;

// Listings published on Telegram after the build are rendered on first visit.
export async function generateStaticParams() {
  return (await getCatalogue()).farms.map((f) => ({ id: f.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  await getCatalogue();
  const farm = getFarm((await params).id);
  return farm ? { title: farm.name.en, description: `${farm.speciality.en} from ${farm.town.en}${farm.distanceKm ? `, ${farm.distanceKm} km from Liwa` : ""}.` } : {};
}

export default async function FarmPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalogue = await getCatalogue();
  if (!getFarm(id)) notFound();
  // Also sent with this page, so a listing newer than the app shell the visitor opened is known here too.
  return (
    <CatalogueSync catalogue={catalogue}>
      <FarmView id={id} />
    </CatalogueSync>
  );
}
