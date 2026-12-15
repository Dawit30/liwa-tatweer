import { farms, products } from "@/lib/data";

// Built once at deploy time. The service worker reads it to know which pages to save for offline use.
export const dynamic = "force-static";

export function GET() {
  const pages = [
    "/",
    "/farms",
    "/map",
    "/checkout",
    "/orders",
    "/assistant",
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
  ];
  return Response.json({ pages, assets });
}
