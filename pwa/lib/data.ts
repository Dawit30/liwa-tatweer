/**
 * Hayyak sample data.
 * Every farm, person, price and quantity here is fictional (PRD §7, §8).
 * Never add "organic", "certified" or "ADAFSA verified" claims to this data.
 */

export type Lang = "en" | "ar";
export type L = { en: string; ar: string };

/** "other" is for Telegram listings with no category. */
export type Category = "dates" | "honey" | "vegetables" | "other";

export type ArtKey =
  | "dates"
  | "datesLight"
  | "syrup"
  | "basket"
  | "honey"
  | "honeyDark"
  | "greens"
  | "herbs";

export type CoverKey = "palms" | "honey" | "greens";

export interface Farm {
  id: string;
  name: L;
  town: L;
  /** 0 when unknown (a farm that listed on Telegram without a location). */
  distanceKm: number;
  categories: Category[];
  cover: CoverKey;
  /** Cover photo URL. */
  image?: string;
  /** Short line for cards, e.g. "Khalas & Sukkari dates". */
  speciality: L;
  farmer: { name: L; initials: string; role: L };
  story: L;
  knownFor: L[];
}

export interface BulkTier {
  /** Smallest quantity (in units) this tier applies to. */
  min: number;
  /** Optional upper bound, used only for the label. */
  max?: number;
  price: number;
}

export interface Product {
  id: string;
  farmId: string;
  name: L;
  category: Category;
  art: ArtKey;
  /** Product photo URL; the illustration is only a fallback. */
  image?: string;
  /** Background behind the art on cards. */
  tint: string;
  price: number;
  /** Unit name after "per", e.g. "kg", "jar". */
  unit: L;
  /** Stock currently listed by the farmer, in units. */
  available: number;
  maxPerOrder: number;
  /** True when stock is already at the pickup hub. */
  availableNow: boolean;
  /** Shown when availableNow is false. */
  readyFrom?: L;
  harvested: L;
  freshness: L;
  description: L;
  tiers?: BulkTier[];
  popular?: boolean;
}

export interface Bundle {
  id: string;
  name: L;
  price: number;
  description: L;
  contents: L[];
  farmIds: string[];
}

export interface Hub {
  id: string;
  name: L;
  area: L;
  hours: L;
  note: L;
  /** Search text for map apps. No exact pin until the hub site is confirmed. */
  mapsQuery: string;
}

export interface TimeSlot {
  id: string;
  day: L;
  time: L;
}

export const FESTIVAL = {
  name: { en: "Liwa International Festival", ar: "مهرجان ليوا الدولي" },
  dates: { en: "11 Dec – 2 Jan", ar: "١١ ديسمبر – ٢ يناير" },
};

const sampleFarms: Farm[] = [
  {
    id: "nakhla-farm",
    name: { en: "Nakhla Farm", ar: "مزرعة نخلة" },
    town: { en: "Madinat Zayed", ar: "مدينة زايد" },
    distanceKm: 84,
    categories: ["dates"],
    cover: "palms",
    speciality: { en: "Khalas & Sukkari dates", ar: "تمر خلاص وسكري" },
    farmer: {
      name: { en: "Abu Rashid", ar: "أبو راشد" },
      initials: "AR",
      role: { en: "third generation", ar: "الجيل الثالث" },
    },
    story: {
      en: "“My father planted these 340 palms in the 1980s. I still harvest by hand at dawn. During the festival I send a voice note each morning, and my dates reach the camps without me leaving the farm.”",
      ar: "«زرع والدي هذه النخلات الـ٣٤٠ في الثمانينيات. ما زلت أحصد بيدي عند الفجر. خلال المهرجان أرسل رسالة صوتية كل صباح، فتصل تموري إلى المخيمات دون أن أغادر المزرعة.»",
    },
    knownFor: [
      { en: "Khalas dates", ar: "تمر خلاص" },
      { en: "Sukkari dates", ar: "تمر سكري" },
      { en: "Date syrup (dibs)", ar: "دبس التمر" },
      { en: "Palm-frond baskets", ar: "سلال الخوص" },
    ],
  },
  {
    id: "al-sidra-honey",
    name: { en: "Al Sidra Honey", ar: "عسل السدرة" },
    town: { en: "Mirfa", ar: "المرفأ" },
    distanceKm: 132,
    categories: ["honey"],
    cover: "honey",
    speciality: { en: "Sidr & Samar honey", ar: "عسل السدر والسمر" },
    farmer: {
      name: { en: "Umm Saeed", ar: "أم سعيد" },
      initials: "US",
      role: { en: "beekeeper for 18 years", ar: "نحّالة منذ ١٨ عاماً" },
    },
    story: {
      en: "“Our hives follow the sidr and samar trees along the coast road. Each jar is from one season and one valley, and I write the harvest month on every lid by hand.”",
      ar: "«تتبع خلايانا أشجار السدر والسمر على طريق الساحل. كل برطمان من موسم واحد ووادٍ واحد، وأكتب شهر القطف على كل غطاء بيدي.»",
    },
    knownFor: [
      { en: "Sidr honey", ar: "عسل السدر" },
      { en: "Samar honey", ar: "عسل السمر" },
      { en: "Honeycomb pieces", ar: "قطع الشمع" },
    ],
  },
  {
    id: "wadi-greens",
    name: { en: "Wadi Greens", ar: "خضار الوادي" },
    town: { en: "Ghayathi", ar: "غياثي" },
    distanceKm: 146,
    categories: ["vegetables"],
    cover: "greens",
    speciality: { en: "Herbs, leafy greens", ar: "أعشاب وخضار ورقية" },
    farmer: {
      name: { en: "Khalid & Noura", ar: "خالد ونورة" },
      initials: "KN",
      role: { en: "family greenhouse", ar: "بيت محمي عائلي" },
    },
    story: {
      en: "“We grow in two shaded greenhouses behind our house. Herbs are cut the evening before pickup, so they reach your camp still smelling of the farm.”",
      ar: "«نزرع في بيتين محميين خلف منزلنا. نقطف الأعشاب مساء اليوم السابق للاستلام، فتصل إلى مخيمك وما زالت تحمل رائحة المزرعة.»",
    },
    knownFor: [
      { en: "Mint & basil", ar: "نعناع وريحان" },
      { en: "Rocca (jarjeer)", ar: "جرجير" },
      { en: "Salad leaves", ar: "أوراق السلطة" },
    ],
  },
];

/** Bulk price tiers for Khalas dates (PRD §7). */
export const khalasTiers: BulkTier[] = [
  { min: 1, max: 4, price: 40 },
  { min: 5, price: 36 },
  { min: 10, price: 34 },
];

const sampleProducts: Product[] = [
  {
    id: "khalas-dates",
    farmId: "nakhla-farm",
    name: { en: "Khalas dates", ar: "تمر خلاص" },
    category: "dates",
    art: "dates",
    tint: "#F2E8D8",
    price: 40,
    unit: { en: "kg", ar: "كغ" },
    available: 20,
    maxPerOrder: 20,
    availableNow: true,
    harvested: { en: "Harvested 28 Aug 2026 · packed 8 Dec", ar: "قُطف ٢٨ أغسطس ٢٠٢٦ · عُبّئ ٨ ديسمبر" },
    freshness: {
      en: "Hand-picked at dawn, sun-cured on the farm and packed in 1 kg trays. Keeps 3 months in a cool box.",
      ar: "تُقطف يدوياً عند الفجر وتُجفف بالشمس في المزرعة وتُعبّأ في صوانٍ سعة ١ كغ. تبقى ٣ أشهر في مكان بارد.",
    },
    description: {
      en: "Soft, caramel-sweet Khalas, the classic date of Al Dhafra.",
      ar: "تمر خلاص طري بطعم الكراميل، التمر الأشهر في الظفرة.",
    },
    tiers: khalasTiers,
    popular: true,
  },
  {
    id: "sukkari-dates",
    farmId: "nakhla-farm",
    name: { en: "Sukkari dates", ar: "تمر سكري" },
    category: "dates",
    art: "datesLight",
    tint: "#F0E3CB",
    price: 55,
    unit: { en: "kg", ar: "كغ" },
    available: 12,
    maxPerOrder: 10,
    availableNow: true,
    harvested: { en: "Harvested 4 Sep 2026 · packed 9 Dec", ar: "قُطف ٤ سبتمبر ٢٠٢٦ · عُبّئ ٩ ديسمبر" },
    freshness: {
      en: "Golden, crisp-skinned dates packed in 1 kg boxes. Best within 6 weeks.",
      ar: "تمر ذهبي بقشرة مقرمشة في علب ١ كغ. يُفضّل خلال ٦ أسابيع.",
    },
    description: {
      en: "Melt-in-the-mouth Sukkari, lovely with Arabic coffee by the fire.",
      ar: "سكري يذوب في الفم، رائع مع القهوة العربية بجانب النار.",
    },
    popular: true,
  },
  {
    id: "date-syrup",
    farmId: "nakhla-farm",
    name: { en: "Date syrup", ar: "دبس التمر" },
    category: "dates",
    art: "syrup",
    tint: "#EFE1CC",
    price: 30,
    unit: { en: "bottle", ar: "زجاجة" },
    available: 24,
    maxPerOrder: 6,
    availableNow: true,
    harvested: { en: "Cooked 1 Dec 2026 · 500 ml bottle", ar: "طُبخ ١ ديسمبر ٢٠٢٦ · زجاجة ٥٠٠ مل" },
    freshness: {
      en: "Slow-cooked from last season's Khalas. No added sugar. Keeps 12 months sealed.",
      ar: "مطبوخ على نار هادئة من خلاص الموسم الماضي. دون سكر مضاف. يبقى ١٢ شهراً مغلقاً.",
    },
    description: {
      en: "Dark, rich dibs for pancakes, tahini or camp breakfasts.",
      ar: "دبس داكن وغني للفطائر والطحينة وفطور المخيم.",
    },
  },
  {
    id: "palm-basket",
    farmId: "nakhla-farm",
    name: { en: "Palm-frond basket", ar: "سلة خوص" },
    category: "dates",
    art: "basket",
    tint: "#ECE2CF",
    price: 45,
    unit: { en: "piece", ar: "قطعة" },
    available: 8,
    maxPerOrder: 4,
    availableNow: false,
    readyFrom: { en: "Ready at the hub from 18 Dec", ar: "جاهزة في المركز من ١٨ ديسمبر" },
    harvested: { en: "Woven Nov 2026 · each one different", ar: "نُسجت نوفمبر ٢٠٢٦ · كل قطعة مختلفة" },
    freshness: {
      en: "Hand-woven from dried palm fronds by the farm family. About 30 cm wide.",
      ar: "منسوجة يدوياً من سعف النخيل المجفف بأيدي عائلة المزرعة. عرضها نحو ٣٠ سم.",
    },
    description: {
      en: "A keepsake from the oasis, sized for a kilo of dates.",
      ar: "تذكار من الواحة، يتسع لكيلو من التمر.",
    },
  },
  {
    id: "sidr-honey",
    farmId: "al-sidra-honey",
    name: { en: "Sidr honey", ar: "عسل السدر" },
    category: "honey",
    art: "honey",
    tint: "#F6E6C6",
    price: 85,
    unit: { en: "500 g jar", ar: "برطمان ٥٠٠ غ" },
    available: 15,
    maxPerOrder: 5,
    availableNow: true,
    harvested: { en: "Harvested Oct 2026 · jarred 2 Dec", ar: "قُطف أكتوبر ٢٠٢٦ · عُبّئ ٢ ديسمبر" },
    freshness: {
      en: "Raw and unheated, from a single autumn flow. Store at room temperature.",
      ar: "خام وغير مُسخّن، من موسم خريف واحد. يُحفظ بدرجة حرارة الغرفة.",
    },
    description: {
      en: "Thick, buttery sidr honey with a gentle warmth.",
      ar: "عسل سدر كثيف بقوام زبدي ودفء لطيف.",
    },
    popular: true,
  },
  {
    id: "samar-honey",
    farmId: "al-sidra-honey",
    name: { en: "Samar honey", ar: "عسل السمر" },
    category: "honey",
    art: "honeyDark",
    tint: "#F1DEC0",
    price: 70,
    unit: { en: "500 g jar", ar: "برطمان ٥٠٠ غ" },
    available: 10,
    maxPerOrder: 5,
    availableNow: false,
    readyFrom: { en: "Ready at the hub from 20 Dec", ar: "جاهز في المركز من ٢٠ ديسمبر" },
    harvested: { en: "Harvested Jun 2026 · jarred 5 Dec", ar: "قُطف يونيو ٢٠٢٦ · عُبّئ ٥ ديسمبر" },
    freshness: {
      en: "Dark, strong desert honey from acacia blossoms. Store at room temperature.",
      ar: "عسل صحراوي داكن وقوي من أزهار السمر. يُحفظ بدرجة حرارة الغرفة.",
    },
    description: {
      en: "Bold and slightly smoky, a favourite with camel-milk tea.",
      ar: "قوي ومدخّن قليلاً، مفضّل مع شاي حليب النوق.",
    },
  },
  {
    id: "herb-bundle",
    farmId: "wadi-greens",
    name: { en: "Fresh herb bundle", ar: "باقة أعشاب طازجة" },
    category: "vegetables",
    art: "herbs",
    tint: "#E4ECDF",
    price: 15,
    unit: { en: "bunch", ar: "حزمة" },
    available: 40,
    maxPerOrder: 10,
    availableNow: true,
    harvested: { en: "Cut the evening before pickup", ar: "تُقطف مساء اليوم السابق للاستلام" },
    freshness: {
      en: "Mint, basil and rocca, wrapped in damp cloth. Use within 3 days.",
      ar: "نعناع وريحان وجرجير ملفوفة بقماش رطب. تُستخدم خلال ٣ أيام.",
    },
    description: {
      en: "Everything for mint tea and a camp salad.",
      ar: "كل ما تحتاجه لشاي النعناع وسلطة المخيم.",
    },
    popular: true,
  },
  {
    id: "salad-box",
    farmId: "wadi-greens",
    name: { en: "Leafy greens box", ar: "صندوق خضار ورقية" },
    category: "vegetables",
    art: "greens",
    tint: "#E1E9D5",
    price: 25,
    unit: { en: "box", ar: "صندوق" },
    available: 18,
    maxPerOrder: 6,
    availableNow: true,
    harvested: { en: "Picked the morning of pickup", ar: "تُقطف صباح يوم الاستلام" },
    freshness: {
      en: "About 800 g of lettuce, rocca and baby spinach. Keep in the cool box.",
      ar: "نحو ٨٠٠ غ من الخس والجرجير والسبانخ الصغيرة. تُحفظ في صندوق التبريد.",
    },
    description: {
      en: "Crisp greens for six people, washed and ready.",
      ar: "خضار مقرمشة تكفي ستة أشخاص، مغسولة وجاهزة.",
    },
  },
];

/**
 * Seed photos for the sample farms and products: freely licensed files on
 * Wikimedia Commons (credits in PHOTOS.md). Farmers replace them by sending a
 * photo to the Telegram bot; the database copy wins over these.
 */
export const commonsPhoto = (file: string, width = 800) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replaceAll(" ", "_"))}?width=${width}`;

/** Liwa dunes, for the home and welcome screens. */
export const HERO_PHOTO = "Liwa Desert - Empty Quarter - Abu Dhabi UAE.jpg";

export const SEED_PHOTOS: Record<string, string> = {
  "nakhla-farm": "Palm trees around Dhafeer Fort, Liwa 01.jpg",
  "al-sidra-honey": "Apiary 259F.JPG",
  "wadi-greens": "Leaf-Lettuce-field.jpg",
  "khalas-dates": "Dattes deglet from Biskra.jpg",
  "sukkari-dates": "Dattes Ftimi.JPG",
  "date-syrup": "Rub-libyan-syrup.JPG",
  "palm-basket": "Palm Frond Basket.jpg",
  "sidr-honey": "Honey from jar.jpg",
  "samar-honey": "Runny hunny.jpg",
  "herb-bundle": "Fresh mint leaves.jpg",
  "salad-box":
    "Starr-170627-0207-Lactuca sativa-variety of salad greens in rows-Hydroponics Greenhouse Sand Island-Midway Atoll (36319966221).jpg",
};

const withPhoto = <T extends { id: string; image?: string }>(x: T): T =>
  SEED_PHOTOS[x.id] ? { ...x, image: commonsPhoto(SEED_PHOTOS[x.id]) } : x;

export const SAMPLE_FARMS: readonly Farm[] = sampleFarms.map(withPhoto);
export const SAMPLE_PRODUCTS: readonly Product[] = sampleProducts.map(withPhoto);

/**
 * The live catalogue. It starts as the sample data and is replaced by what is
 * in Supabase (lib/catalogue.ts) before the app renders, so every screen and
 * the cart helpers below read one list. Replaced in place, never reassigned.
 */
export const farms: Farm[] = [...SAMPLE_FARMS];
export const products: Product[] = [...SAMPLE_PRODUCTS];

export interface Catalogue {
  farms: Farm[];
  products: Product[];
  /** False when the database could not be reached and the sample data is shown. */
  live: boolean;
}

export function loadCatalogue(c: Pick<Catalogue, "farms" | "products">) {
  farms.splice(0, farms.length, ...c.farms);
  products.splice(0, products.length, ...c.products);
}

export const bundle: Bundle = {
  id: "camp-box",
  name: { en: "Camp Box for Six", ar: "صندوق المخيم لستة" },
  price: 165,
  description: {
    en: "Khalas dates 2 kg, Sidr honey, fresh greens and herbs from 3 farms. Ready at the hub.",
    ar: "٢ كغ تمر خلاص، عسل سدر، خضار وأعشاب طازجة من ٣ مزارع. جاهز في المركز.",
  },
  contents: [
    { en: "Khalas dates · 2 kg", ar: "تمر خلاص · ٢ كغ" },
    { en: "Sidr honey · 500 g jar", ar: "عسل سدر · ٥٠٠ غ" },
    { en: "Leafy greens box", ar: "صندوق خضار ورقية" },
    { en: "Fresh herb bundle", ar: "باقة أعشاب طازجة" },
  ],
  farmIds: ["nakhla-farm", "al-sidra-honey", "wadi-greens"],
};

export const hub: Hub = {
  id: "liwa-hub",
  name: { en: "Hayyak Pickup Hub", ar: "مركز استلام حياك" },
  area: { en: "Near the camping area", ar: "بالقرب من منطقة التخييم" },
  hours: { en: "Open daily 10 am – 8 pm", ar: "يفتح يومياً ١٠ ص – ٨ م" },
  note: { en: "Liwa International Festival", ar: "مهرجان ليوا الدولي" },
  mapsQuery: "Liwa International Festival, Al Dhafra, Abu Dhabi",
};

export const hubMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hub.mapsQuery)}`;

export const timeSlots: TimeSlot[] = [
  { id: "today-16", day: { en: "Today", ar: "اليوم" }, time: { en: "4–6 pm", ar: "٤–٦ م" } },
  { id: "today-18", day: { en: "Today", ar: "اليوم" }, time: { en: "6–8 pm", ar: "٦–٨ م" } },
  { id: "tomorrow-10", day: { en: "Tomorrow", ar: "غداً" }, time: { en: "10 am–12 pm", ar: "١٠ ص–١٢ م" } },
  { id: "tomorrow-16", day: { en: "Tomorrow", ar: "غداً" }, time: { en: "4–6 pm", ar: "٤–٦ م" } },
];

/* ---------- helpers ---------- */

export const getFarm = (id: string) => farms.find((f) => f.id === id);
export const getProduct = (id: string) => products.find((p) => p.id === id);
export const getSlot = (id: string) => timeSlots.find((s) => s.id === id);
export const productsOfFarm = (farmId: string) => products.filter((p) => p.farmId === farmId);
export const farmAvailableNow = (farmId: string) => productsOfFarm(farmId).some((p) => p.availableNow);

/** Unit price for a quantity, applying bulk tiers when the product has them. */
export function unitPrice(product: Product, qty: number): number {
  if (!product.tiers?.length) return product.price;
  let price = product.price;
  for (const tier of product.tiers) if (qty >= tier.min) price = tier.price;
  return price;
}

/**
 * Pickup window for a slot id ("today-16" = 4–6 pm UAE time), counted from the
 * day the order was placed (`from`, default now). Every slot lasts two hours.
 */
export function slotWindow(slotId: string, from: Date = new Date()): { start: Date; end: Date } | undefined {
  const m = /^(today|tomorrow)-(\d{1,2})$/.exec(slotId);
  if (!m) return undefined;
  const gulf = new Date(from.getTime() + 4 * 3600_000);
  gulf.setUTCDate(gulf.getUTCDate() + (m[1] === "tomorrow" ? 1 : 0));
  const start = new Date(Date.UTC(gulf.getUTCFullYear(), gulf.getUTCMonth(), gulf.getUTCDate(), Number(m[2]) - 4));
  return { start, end: new Date(start.getTime() + 2 * 3600_000) };
}

/** Most a single order may contain of a product. */
export const maxQty = (p: Product) => Math.min(p.maxPerOrder, p.available);
