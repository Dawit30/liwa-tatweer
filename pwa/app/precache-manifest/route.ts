import { getCatalogue } from "@/lib/catalogue";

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
