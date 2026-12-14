import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreView } from "@/components/views/ExploreView";

export const metadata: Metadata = { title: "Explore farms" };

export default function FarmsPage() {
  // useSearchParams needs a Suspense boundary for static rendering.
  return (
    <Suspense fallback={<main className="page" />}>
      <ExploreView />
    </Suspense>
  );
}
