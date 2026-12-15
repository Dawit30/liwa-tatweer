import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { UNIT_LABEL } from "./telegram/copy";
import {
  SAMPLE_FARMS,
  SAMPLE_PRODUCTS,
  commonsPhoto,
  loadCatalogue,
  type ArtKey,
  type Catalogue,
  type Category,
  type CoverKey,
  type Farm,
  type L,
  type Product,
} from "./data";
import type { Database } from "./supabase/types";

/** How long a rendered catalogue is reused before Supabase is asked again. */
export const CATALOGUE_TTL = 60;

const LIWA = { lat: 23.13, lon: 53.77 };

const FARMS = "id, slug, name, description, location_text, latitude, longitude, cover_image_url";
const PRODUCTS =
  "id, slug, farm_id, name, name_ar, description, price, unit, stock_quantity, image_url, harvest_date, created_at, categories(slug)";

const both = (s: string): L => ({ en: s, ar: s });
const ART: Record<Category, ArtKey> = { dates: "dates", honey: "honey", vegetables: "greens", other: "basket" };
const TINT: Record<Category, string> = { dates: "#F1E2C6", honey: "#F6E6C6", vegetables: "#E3ECD8", other: "#F2E8D8" };
const COVER: Record<Category, CoverKey> = { dates: "palms", honey: "honey", vegetables: "greens", other: "palms" };
const DEFAULT_COVER: Record<CoverKey, string> = {
  palms: "Palm trees around Dhafeer Fort, Liwa 01.jpg",
  honey: "Apiary 259F.JPG",
  greens: "Leaf-Lettuce-field.jpg",
};

/** Great-circle distance to Liwa, rounded to the kilometre. */
function kmFromLiwa(lat: number, lon: number) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat - LIWA.lat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) * Math.cos(LIWA.lat * rad) * Math.sin(((lon - LIWA.lon) * rad) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(a)));
}

const monthYear = (iso: string, lang: "en" | "ar") =>
  new Date(iso).toLocaleDateString(lang === "ar" ? "ar-AE" : "en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dubai" });

/**
 * Farms and products as visitors see them, from Supabase. The three sample
 * farms keep their written stories and bulk prices (matched by slug); anything
 * a farmer listed on Telegram is shown with what the bot collected. Falls back
 * to the sample data when the database can't be reached, so the app still opens.
 */
export const getCatalogue = cache(async (): Promise<Catalogue> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const sample = { farms: [...SAMPLE_FARMS], products: [...SAMPLE_PRODUCTS], live: false };
  if (!url || !key) return keep(sample);

  const db = createClient<Database>(url, key, {
    auth: { persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, next: { revalidate: CATALOGUE_TTL, tags: ["catalogue"] } }) },
  });
  try {
    const [f, p] = await Promise.all([
      db.from("farms").select(FARMS).eq("is_active", true).order("created_at"),
      db.from("products").select(PRODUCTS).eq("is_available", true).gt("stock_quantity", 0).order("created_at", { ascending: false }),
    ]);
    if (f.error) throw f.error;
    if (p.error) throw p.error;

    const farmKey = new Map(f.data.map((r) => [r.id, r.slug ?? r.id]));
    const products = p.data.flatMap((r): Product[] => {
      const farmId = farmKey.get(r.farm_id);
      if (!farmId) return [];
      const id = r.slug ?? r.id;
      const known = SAMPLE_PRODUCTS.find((s) => s.id === id);
      const category = (r.categories?.slug as Category | undefined) ?? known?.category ?? "other";
      const name: L = { en: r.name, ar: r.name_ar ?? r.name };
      const stock = Number(r.stock_quantity);
      const image = r.image_url ?? known?.image;
      if (known)
        return [{ ...known, farmId, name, price: Number(r.price), available: stock, maxPerOrder: Math.min(known.maxPerOrder, stock), image }];
      const unit = UNIT_LABEL[r.unit] ?? both(r.unit);
      const listed = r.harvest_date ?? r.created_at;
      return [
        {
          id,
          farmId,
          name,
          category,
          art: ART[category],
          image,
          tint: TINT[category],
          price: Number(r.price),
          unit,
          available: stock,
          maxPerOrder: Math.min(10, stock),
          availableNow: true,
          harvested: r.harvest_date
            ? { en: `Harvested ${monthYear(listed, "en")}`, ar: `قُطف ${monthYear(listed, "ar")}` }
            : { en: `Listed ${monthYear(listed, "en")}`, ar: `أُضيف ${monthYear(listed, "ar")}` },
          freshness: { en: "Listed by the farmer on Telegram.", ar: "أضافه المزارع عبر تيليجرام." },
          description: both(r.description ?? ""),
          // New listings go on the home screen.
          popular: true,
        },
      ];
    });

    const farms = f.data.flatMap((r): Farm[] => {
      const id = r.slug ?? r.id;
      const own = products.filter((x) => x.farmId === id);
      const known = SAMPLE_FARMS.find((s) => s.id === id);
      if (known) return [{ ...known, image: r.cover_image_url ?? known.image }];
      if (!own.length) return []; // a farmer who hasn't listed anything yet
      const categories = [...new Set(own.map((x) => x.category))];
      const cover = COVER[categories[0]];
      const names = own.map((x) => x.name);
      return [
        {
          id,
          name: both(r.name),
          town: both(r.location_text ?? "Al Dhafra"),
          distanceKm: r.latitude != null && r.longitude != null ? kmFromLiwa(r.latitude, r.longitude) : 0,
          categories,
          cover,
          image: r.cover_image_url ?? own.find((x) => x.image)?.image ?? commonsPhoto(DEFAULT_COVER[cover]),
          speciality: { en: names.slice(0, 2).map((n) => n.en).join(" & "), ar: names.slice(0, 2).map((n) => n.ar).join(" و") },
          farmer: {
            name: both(r.name),
            initials: r.name.trim().slice(0, 2).toUpperCase(),
            role: { en: "lists on Telegram", ar: "يعرض عبر تيليجرام" },
          },
          story: both(r.description ?? ""),
          knownFor: names.slice(0, 4),
        },
      ];
    });
    const shown = new Set(farms.map((x) => x.id));
    return keep({ farms, products: products.filter((x) => shown.has(x.farmId)), live: true });
  } catch (err) {
    console.error("catalogue: using sample data", err);
    return keep(sample);
  }
});

/** Also fills the server's copy of the catalogue, for server components that use lib/data helpers. */
function keep(c: Catalogue) {
  loadCatalogue(c);
  return c;
}
