import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogueSync } from "@/components/CatalogueSync";
import { getCatalogue } from "@/lib/catalogue";
import { getProduct } from "@/lib/data";
import { ProductView } from "@/components/views/ProductView";

export const revalidate = 60;

// Listings published on Telegram after the build are rendered on first visit.
export async function generateStaticParams() {
  return (await getCatalogue()).products.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  await getCatalogue();
  const p = getProduct((await params).id);
  return p ? { title: p.name.en, description: p.description.en } : {};
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalogue = await getCatalogue();
  if (!getProduct(id)) notFound();
  // Also sent with this page, so a listing newer than the app shell the visitor opened is known here too.
  return (
    <CatalogueSync catalogue={catalogue}>
      <ProductView id={id} />
    </CatalogueSync>
  );
}
