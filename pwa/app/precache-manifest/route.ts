import { getCatalogue } from "@/lib/catalogue";
import { ALL_CLIP_URLS } from "@/lib/guideAudio";

// The service worker reads this to know which pages to save for offline use.
export const revalidate = 300;

export async function GET() {
  const { farms, products } = await getCatalogue();
  const pages = [
    "/",
    "/farms",
    "/map",
    "/checkout",
    "/orders",
    "/offline",
    "/welcome",
    "/farmer",
    "/auth",
    "/profile",
    // Any order page works as a shell for every order while offline.
    "/orders/offline-shell",
    ...farms.map((f) => `/farms/${f.id}`),
    ...products.map((p) => `/products/${p.id}`),
  ];
  const assets = [
    "/manifest.webmanifest",
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/icons/icon-maskable-512.png",
    "/icons/apple-touch-icon.png",
    // The map guide's ElevenLabs voice lines, so turn-by-turn audio works offline.
    ...ALL_CLIP_URLS,
  ];
  return Response.json({ pages, assets });
}
