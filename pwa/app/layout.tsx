import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { SvgSymbols } from "@/components/Art";
import { CatalogueSync } from "@/components/CatalogueSync";
import { getCatalogue } from "@/lib/catalogue";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Hayyak · Farm to camp", template: "%s · Hayyak" },
  description: "Pre-order dates, honey and greens from small Al Dhafra farms and collect them at the Hayyak Pickup Hub during Liwa International Festival.",
  applicationName: "Hayyak",
  appleWebApp: { capable: true, title: "Hayyak", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF7F1",
};

// Applies the saved language before first paint, so Arabic users don't see an LTR flash.
const langScript = `try{var l=localStorage.getItem("liwa:lang");if(l==="ar"){document.documentElement.lang="ar";document.documentElement.dir="rtl"}}catch(e){}`;

// Farms and products come from Supabase; re-read them at most once a minute.
export const revalidate = 60;

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: langScript }} />
      </head>
      <body>
        <SvgSymbols />
        <CatalogueSync catalogue={await getCatalogue()}>
          <StoreProvider>
            <AppShell>{children}</AppShell>
          </StoreProvider>
        </CatalogueSync>
      </body>
    </html>
  );
}
