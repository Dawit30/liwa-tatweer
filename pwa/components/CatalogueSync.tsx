"use client";

import type { ReactNode } from "react";
import { loadCatalogue, type Catalogue } from "@/lib/data";

/**
 * Puts the catalogue the server read from Supabase into the browser's copy of
 * lib/data, before anything below it renders.
 */
export function CatalogueSync({ catalogue, children }: { catalogue: Catalogue; children: ReactNode }) {
  loadCatalogue(catalogue);
  return children;
}
