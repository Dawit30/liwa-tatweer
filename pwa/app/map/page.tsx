import type { Metadata } from "next";
import { Suspense } from "react";
import { MapView } from "@/components/views/MapView";
import "./map.css";

export const metadata: Metadata = { title: "Festival map" };

export default function MapPage() {
  // useSearchParams (?to=<place id>) needs a Suspense boundary for static rendering.
  return (
    <Suspense fallback={<main className="page" />}>
      <MapView />
    </Suspense>
  );
}
