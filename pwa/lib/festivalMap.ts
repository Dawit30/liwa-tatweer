import type { L } from "./data";

/**
 * Festival site map for in-app navigation.
 *
 * Shapes and points are traced from the official Liwa 2027 festival map and
 * simplified. Map units ("u") are a flat local grid: x grows east, y grows south.
 * The map's geographic anchor below is an estimate (the festival grounds at the
 * foot of Moreeb Dune) and must be confirmed on site; visitors can also fix the
 * offset in the app with "I'm here" calibration, which is saved on the phone.
 */

export type Cat = "activation" | "facility" | "accommodation" | "parking" | "hub";
export type Pt = [number, number];

export const MAP_W = 1000;
export const MAP_H = 540;

/** Geographic anchor of map point ANCHOR_U. Estimate, confirm on site. */
export const GEO = {
  lat: 22.9895,
  lon: 53.788,
  anchor: [500, 270] as Pt,
  /** Metres per map unit (site is roughly 3 km east to west). */
  mPerU: 3,
  /** Map rotation from true north, degrees clockwise. 0 = map is north-up. */
  rotation: 0,
};

/** Visitors farther than this from the site get demo mode (tap the map to place yourself). */
export const ONSITE_RADIUS_M = 4000;

export const CAT_COLOR: Record<Cat, string> = {
  activation: "#8C3B4E",
  facility: "#D9894A",
  accommodation: "#8A8456",
  parking: "#6D6FA6",
  hub: "#3E6B48",
};

export const CAT_LABEL: Record<Cat, L> = {
  activation: { en: "Activities", ar: "الفعاليات" },
  facility: { en: "Facilities", ar: "المرافق" },
  accommodation: { en: "Camps", ar: "الإقامة" },
  parking: { en: "Parking", ar: "المواقف" },
  hub: { en: "Hayyak hub", ar: "مركز حياك" },
};

export interface Zone {
  cat: Exclude<Cat, "hub">;
  pts: Pt[];
}

/** Coloured areas, drawn under the roads. */
export const zones: Zone[] = [
  // west: unserviced camps zone C
  { cat: "accommodation", pts: [[28, 412], [160, 340], [212, 362], [248, 392], [244, 462], [130, 466], [44, 436]] },
  // oasis + maintenance
  { cat: "facility", pts: [[168, 338], [205, 304], [250, 300], [252, 352], [222, 368], [212, 360]] },
  // grand arena / liwa village activities
  { cat: "activation", pts: [[248, 214], [300, 208], [345, 250], [348, 370], [310, 394], [252, 386], [226, 366], [250, 330]] },
  // paid parking
  { cat: "parking", pts: [[232, 180], [298, 170], [300, 204], [236, 206]] },
  // grand arena parking strip
  { cat: "parking", pts: [[300, 206], [326, 208], [372, 360], [348, 370], [345, 250]] },
  // serviced RV parking (north)
  { cat: "accommodation", pts: [[190, 100], [356, 88], [360, 150], [232, 158], [192, 140]] },
  // camps zone D, investment, premium, RV zone D
  { cat: "accommodation", pts: [[356, 88], [398, 78], [470, 322], [380, 340], [362, 150]] },
  // prayer area + liwa village parking
  { cat: "parking", pts: [[246, 392], [286, 396], [282, 472], [246, 472]] },
  // karting track
  { cat: "accommodation", pts: [[288, 396], [332, 400], [330, 466], [290, 466]] },
  // police + hospital
  { cat: "facility", pts: [[332, 392], [378, 384], [404, 440], [352, 466], [332, 462]] },
  // heritage village
  { cat: "activation", pts: [[400, 396], [440, 382], [452, 430], [406, 440]] },
  // al dhafra shooting club / adnoc / activation zone
  { cat: "facility", pts: [[436, 340], [470, 330], [500, 390], [452, 402]] },
  { cat: "activation", pts: [[470, 330], [500, 344], [512, 382], [500, 390]] },
  // service area
  { cat: "facility", pts: [[500, 392], [526, 382], [542, 440], [506, 456]] },
  // unserviced RV parking C1
  { cat: "accommodation", pts: [[420, 446], [500, 440], [512, 480], [452, 496]] },
  // garages strip
  { cat: "facility", pts: [[574, 340], [640, 300], [646, 312], [580, 350]] },
  // freestyle / burnout / showrooms / souk activities band
  { cat: "activation", pts: [[534, 392], [700, 300], [760, 250], [858, 256], [866, 340], [700, 372], [560, 440]] },
  // grand stand + north parkings
  { cat: "parking", pts: [[726, 214], [756, 210], [770, 252], [732, 256]] },
  { cat: "parking", pts: [[786, 246], [850, 222], [852, 240], [790, 258]] },
  // east parking lot
  { cat: "parking", pts: [[900, 244], [964, 250], [964, 340], [900, 342]] },
  // individual / family camps, zone A
  { cat: "accommodation", pts: [[868, 266], [898, 266], [936, 462], [872, 356]] },
  // unserviced camps zone B
  { cat: "accommodation", pts: [[560, 442], [868, 356], [930, 466], [700, 470], [620, 452]] },
  // camps zone B south + royal camp
  { cat: "accommodation", pts: [[632, 462], [928, 476], [930, 520], [880, 522], [640, 490]] },
];

/** Road network: nodes and the roads between them. Used to draw roads and to route. */
export const roadNodes: Record<string, Pt> = {
  A: [560, 0], B: [520, 100], C: [486, 250], D: [470, 330], E: [520, 385], F: [548, 440],
  G: [700, 318], H: [852, 262], I: [967, 255], J: [974, 344], K: [965, 50], L: [700, 372],
  M: [860, 351], N: [862, 305], P: [395, 368], Q: [330, 395], R: [245, 386], S: [162, 318],
  T: [24, 415], V: [413, 446], X: [250, 478], Y: [240, 218], Z: [195, 130], AA: [360, 94],
  BB: [390, 155], CC: [375, 350], DD: [300, 165],
};

export const roads: [string, string][] = [
  ["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"], ["E", "F"], ["E", "G"], ["G", "H"], ["H", "I"],
  ["I", "K"], ["I", "J"], ["F", "L"], ["L", "M"], ["M", "J"], ["H", "N"], ["N", "M"], ["G", "L"],
  ["E", "P"], ["P", "Q"], ["Q", "R"], ["R", "S"], ["S", "T"], ["T", "X"], ["X", "V"], ["V", "F"],
  ["V", "P"], ["S", "Y"], ["Y", "Z"], ["Z", "AA"], ["AA", "BB"], ["Y", "DD"], ["DD", "BB"],
  ["BB", "CC"], ["CC", "P"], ["BB", "D"],
];

export interface Poi {
  id: string;
  cat: Cat;
  at: Pt;
  name: L;
}

export const pois: Poi[] = [
  // Hayyak pickup hub. Sample location until the hub plot is confirmed.
  { id: "hub", cat: "hub", at: [586, 418], name: { en: "Hayyak Pickup Hub", ar: "مركز استلام حياك" } },

  { id: "grand-arena", cat: "activation", at: [278, 248], name: { en: "Grand Arena", ar: "جراند أرينا" } },
  { id: "classic-cars", cat: "activation", at: [260, 272], name: { en: "Classic Cars", ar: "السيارات الكلاسيكية" } },
  { id: "bungee", cat: "activation", at: [288, 284], name: { en: "Bungee Jump", ar: "بانجي جمب" } },
  { id: "water-kart", cat: "activation", at: [308, 282], name: { en: "Go Water Kart", ar: "جو ووتر كارت" } },
  { id: "paintball", cat: "activation", at: [258, 314], name: { en: "Mini Tank Paintball", ar: "دبابات البينتبول المصغّرة" } },
  { id: "bbq", cat: "activation", at: [290, 340], name: { en: "Liwa BBQ Dining", ar: "ليوا باربكيو" } },
  { id: "liwa-village", cat: "activation", at: [320, 348], name: { en: "Liwa Village", ar: "قرية ليوا" } },
  { id: "sports", cat: "activation", at: [378, 108], name: { en: "Sports Amenities", ar: "المرافق الرياضية" } },
  { id: "karting", cat: "activation", at: [300, 424], name: { en: "Karting Track", ar: "حلبة كارتينغ" } },
  { id: "heritage", cat: "activation", at: [420, 408], name: { en: "Heritage Village", ar: "القرية التراثية" } },
  { id: "shooting", cat: "activation", at: [476, 378], name: { en: "Al Dhafra Shooting Club", ar: "نادي الظفرة للرماية" } },
  { id: "activation-zone", cat: "activation", at: [497, 368], name: { en: "Activation Zone", ar: "منطقة الفعاليات" } },
  { id: "freestyle", cat: "activation", at: [620, 368], name: { en: "Freestyle Display", ar: "الاستعراض الحر" } },
  { id: "showrooms", cat: "activation", at: [672, 278], name: { en: "Showrooms", ar: "وكالات السيارات" } },
  { id: "burnout", cat: "activation", at: [668, 342], name: { en: "Liwa Burnout", ar: "ليوا بيرن آوت" } },
  { id: "adnoc-village", cat: "activation", at: [700, 292], name: { en: "ADNOC Village", ar: "قرية أدنوك" } },
  { id: "moreeb-park", cat: "activation", at: [733, 292], name: { en: "Moreeb Park", ar: "حديقة تل مرعب" } },
  { id: "drift", cat: "activation", at: [714, 352], name: { en: "Liwa Drift", ar: "ليوا دريفت" } },
  { id: "souk", cat: "activation", at: [755, 278], name: { en: "Souk", ar: "السوق" } },
  { id: "helipad", cat: "activation", at: [790, 302], name: { en: "Helipad Activities", ar: "أنشطة مهبط الطائرات" } },
  { id: "liwa-walk", cat: "activation", at: [828, 288], name: { en: "Liwa Walk", ar: "ممشى ليوا" } },
  { id: "grand-stand", cat: "activation", at: [758, 218], name: { en: "Grand Stand", ar: "المنصة الرئيسية" } },

  { id: "oasis", cat: "facility", at: [215, 322], name: { en: "Oasis", ar: "الواحة" } },
  { id: "maintenance", cat: "facility", at: [175, 342], name: { en: "Maintenance Team Compound", ar: "مجمع فريق الصيانة" } },
  { id: "prayer-west", cat: "facility", at: [260, 388], name: { en: "Prayer Area (west)", ar: "المصلى (غرب)" } },
  { id: "police", cat: "facility", at: [370, 394], name: { en: "Police Center", ar: "مركز الشرطة" } },
  { id: "hospital", cat: "facility", at: [353, 442], name: { en: "Hospital", ar: "مستشفى" } },
  { id: "adnoc-stations", cat: "facility", at: [447, 408], name: { en: "ADNOC Stations", ar: "محطات أدنوك" } },
  { id: "service-area", cat: "facility", at: [520, 404], name: { en: "Service Area", ar: "منطقة خدمات" } },
  { id: "garages", cat: "facility", at: [603, 308], name: { en: "Garages", ar: "ورش صيانة السيارات" } },
  { id: "prayer-east", cat: "facility", at: [873, 276], name: { en: "Prayer Area (east)", ar: "المصلى (شرق)" } },
  { id: "cafe-east", cat: "facility", at: [888, 264], name: { en: "Cafes & Restaurants", ar: "المقاهي والمطاعم" } },
  { id: "atm", cat: "facility", at: [768, 264], name: { en: "ATM", ar: "الصراف الآلي" } },
  { id: "shops", cat: "facility", at: [776, 352], name: { en: "Shops", ar: "محلات تجارية" } },
  { id: "toilets-west", cat: "facility", at: [65, 418], name: { en: "Toilets (zone C)", ar: "دورات المياه (منطقة C)" } },
  { id: "toilets-centre", cat: "facility", at: [590, 422], name: { en: "Toilets (centre)", ar: "دورات المياه (الوسط)" } },
  { id: "toilets-east", cat: "facility", at: [880, 358], name: { en: "Toilets (east)", ar: "دورات المياه (شرق)" } },

  { id: "camps-c", cat: "accommodation", at: [132, 404], name: { en: "Unserviced Camps Zone C", ar: "مناطق التخييم الحر C" } },
  { id: "rv-serviced", cat: "accommodation", at: [250, 120], name: { en: "Serviced RV Parking", ar: "مواقف الكرفانات المزودة بالخدمات" } },
  { id: "mini-premium", cat: "accommodation", at: [322, 172], name: { en: "Mini Premium Camps", ar: "مخيمات ميني بريميم" } },
  { id: "rv-private", cat: "accommodation", at: [352, 192], name: { en: "RV Private Camps", ar: "تخييم خاص للكرفانات" } },
  { id: "investment", cat: "accommodation", at: [365, 248], name: { en: "Investment Camps", ar: "مساحة التخييم الاستثمارية" } },
  { id: "premium", cat: "accommodation", at: [410, 270], name: { en: "Premium Camps", ar: "مخيمات بريميم" } },
  { id: "camps-d", cat: "accommodation", at: [450, 184], name: { en: "Camps Zone D", ar: "مخيمات منطقة D" } },
  { id: "rv-d", cat: "accommodation", at: [420, 292], name: { en: "Unserviced RV Parking Zone D", ar: "مواقف الكرفانات الحرة D" } },
  { id: "rv-c2", cat: "accommodation", at: [322, 384], name: { en: "Unserviced RV Parking Zone C2", ar: "مواقف الكرفانات الحرة C2" } },
  { id: "rv-c1", cat: "accommodation", at: [462, 448], name: { en: "Unserviced RV Parking Zone C1", ar: "مواقف الكرفانات الحرة C1" } },
  { id: "camps-b-unserviced", cat: "accommodation", at: [705, 402], name: { en: "Unserviced Camps Zone B", ar: "مناطق التخييم الحر B" } },
  { id: "camps-b", cat: "accommodation", at: [820, 478], name: { en: "Camps Zone B", ar: "مخيمات منطقة B" } },
  { id: "individual", cat: "accommodation", at: [900, 302], name: { en: "Individual Camps", ar: "مخيمات الأفراد" } },
  { id: "family", cat: "accommodation", at: [910, 358], name: { en: "Family Camps", ar: "مخيم العائلات" } },
  { id: "camps-a", cat: "accommodation", at: [913, 428], name: { en: "Camps Zone A", ar: "مخيمات منطقة A" } },
  { id: "royal", cat: "accommodation", at: [905, 488], name: { en: "Liwa Royal Camp", ar: "مخيم ليوا الملكي" } },

  { id: "paid-parking", cat: "parking", at: [268, 186], name: { en: "Paid Parking", ar: "موقف مدفوع" } },
  { id: "parking-arena", cat: "parking", at: [340, 316], name: { en: "Parking (Grand Arena)", ar: "مواقف (جراند أرينا)" } },
  { id: "parking-village", cat: "parking", at: [258, 436], name: { en: "Liwa Village Parking", ar: "مواقف قرية ليوا" } },
  { id: "parking-centre", cat: "parking", at: [558, 352], name: { en: "Parking (centre)", ar: "مواقف (الوسط)" } },
  { id: "parking-stand", cat: "parking", at: [840, 224], name: { en: "Parking (Grand Stand)", ar: "مواقف (المنصة الرئيسية)" } },
  { id: "parking-east", cat: "parking", at: [935, 296], name: { en: "Parking (east)", ar: "مواقف (شرق)" } },
  { id: "parking-family", cat: "parking", at: [873, 398], name: { en: "Parking (family camps)", ar: "مواقف (مخيم العائلات)" } },
];

export const getPoi = (id: string | null | undefined) => pois.find((p) => p.id === id);

/** Map copy, kept here so the map adds no keys to the shared dictionary. */
export const MAP_T = {
  title: { en: "Festival map", ar: "خريطة المهرجان" },
  where: { en: "Where to?", ar: "إلى أين؟" },
  search: { en: "Search places", ar: "ابحث عن مكان" },
  all: { en: "All", ar: "الكل" },
  start: { en: "Start", ar: "ابدأ" },
  arView: { en: "AR view", ar: "عرض الواقع المعزز" },
  close: { en: "Close", ar: "إغلاق" },
  locate: { en: "Show my location", ar: "اعرض موقعي" },
  locating: { en: "Finding you…", ar: "جارٍ تحديد موقعك…" },
  live: { en: "Live GPS", ar: "GPS مباشر" },
  demo: { en: "Demo position", ar: "موقع تجريبي" },
  offsite: {
    en: "You're away from the festival, so this is demo mode. Tap the map to place yourself.",
    ar: "أنت بعيد عن المهرجان، هذا وضع تجريبي. اضغط على الخريطة لتحديد موقعك.",
  },
  noGps: {
    en: "Location is off. Tap the map to place yourself, or allow location in settings.",
    ar: "الموقع غير مفعّل. اضغط على الخريطة لتحديد موقعك أو فعّل الموقع من الإعدادات.",
  },
  calibrate: { en: "Wrong spot? Tap where you are", ar: "الموقع غير دقيق؟ اضغط على مكانك" },
  calibrateOn: { en: "Tap the map where you really are", ar: "اضغط على مكانك الفعلي في الخريطة" },
  calibrated: { en: "Position corrected", ar: "تم تصحيح الموقع" },
  resetCal: { en: "Reset correction", ar: "إلغاء التصحيح" },
  simulate: { en: "Simulate walk", ar: "محاكاة المشي" },
  stopSim: { en: "Stop", ar: "إيقاف" },
  arrived: { en: "You have arrived", ar: "لقد وصلت" },
  min: { en: "min walk", ar: "د مشياً" },
  m: { en: "m", ar: "م" },
  km: { en: "km", ar: "كم" },
  compass: { en: "Enable compass", ar: "فعّل البوصلة" },
  noCamera: { en: "Camera not available. Follow the arrow.", ar: "الكاميرا غير متاحة. اتبع السهم." },
  turnLeft: { en: "Turn left", ar: "انعطف يساراً" },
  turnRight: { en: "Turn right", ar: "انعطف يميناً" },
  ahead: { en: "Straight ahead", ar: "إلى الأمام مباشرة" },
  behind: { en: "Turn around", ar: "استدر للخلف" },
  noHeading: { en: "Hold the phone flat and walk to get a direction", ar: "أمسك الهاتف أفقياً وامشِ لتحديد الاتجاه" },
  tapHint: { en: "Tap a place on the map or pick one below", ar: "اضغط على مكان في الخريطة أو اختر من القائمة" },
  approx: { en: "Map is approximate, follow festival signs", ar: "الخريطة تقريبية، اتبع لافتات المهرجان" },
  zoomIn: { en: "Zoom in", ar: "تكبير" },
  zoomOut: { en: "Zoom out", ar: "تصغير" },
  navTo: { en: "Navigate to the hub", ar: "انتقل إلى المركز" },
  drive: { en: "Driving to the festival? Open Google Maps", ar: "متجه إلى المهرجان بالسيارة؟ افتح خرائط Google" },
  navHint: { en: "Live directions to the hub, camps and activities", ar: "اتجاهات مباشرة إلى المركز والمخيمات والفعاليات" },
} satisfies Record<string, L>;

/* ---------- geometry ---------- */

const R_LAT = 110574;
const rLon = () => 111320 * Math.cos((GEO.lat * Math.PI) / 180);

/** GPS to map units, before any user calibration offset. */
export function geoToMap(lat: number, lon: number): Pt {
  const east = (lon - GEO.lon) * rLon();
  const north = (lat - GEO.lat) * R_LAT;
  const a = (-GEO.rotation * Math.PI) / 180;
  const e = east * Math.cos(a) - north * Math.sin(a);
  const n = east * Math.sin(a) + north * Math.cos(a);
  return [GEO.anchor[0] + e / GEO.mPerU, GEO.anchor[1] - n / GEO.mPerU];
}

export const distU = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const distM = (a: Pt, b: Pt) => distU(a, b) * GEO.mPerU;

/** Compass bearing (degrees from true north, clockwise) from a to b. */
export function bearing(a: Pt, b: Pt) {
  const deg = (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180) / Math.PI + GEO.rotation;
  return (deg + 360) % 360;
}

function project(p: Pt, a: Pt, b: Pt): { pt: Pt; t: number } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len));
  return { pt: [a[0] + t * dx, a[1] + t * dy], t };
}

/** Nearest point on the road network. */
function snap(p: Pt) {
  let best = { d: Infinity, pt: p as Pt, edge: roads[0] };
  for (const edge of roads) {
    const { pt } = project(p, roadNodes[edge[0]], roadNodes[edge[1]]);
    const d = distU(p, pt);
    if (d < best.d) best = { d, pt, edge };
  }
  return best;
}

/**
 * Walking route along the roads: start → nearest road → shortest path → destination.
 * Falls back to a straight line when that is shorter or both points are close.
 */
export function route(from: Pt, to: Pt): Pt[] {
  const direct = distU(from, to);
  if (direct < 40) return [from, to];
  const s = snap(from);
  const e = snap(to);

  const adj = new Map<string, { to: string; w: number }[]>();
  const add = (a: string, b: string, w: number) => {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a)!.push({ to: b, w });
    adj.get(b)!.push({ to: a, w });
  };
  const pos: Record<string, Pt> = { ...roadNodes, __s: s.pt, __e: e.pt };
  for (const [a, b] of roads) {
    const sameS = s.edge[0] === a && s.edge[1] === b;
    const sameE = e.edge[0] === a && e.edge[1] === b;
    if (!sameS && !sameE) add(a, b, distU(roadNodes[a], roadNodes[b]));
  }
  for (const [id, edge] of [["__s", s.edge], ["__e", e.edge]] as const) {
    add(id, edge[0], distU(pos[id], roadNodes[edge[0]]));
    add(id, edge[1], distU(pos[id], roadNodes[edge[1]]));
  }
  if (s.edge === e.edge) add("__s", "__e", distU(s.pt, e.pt));

  // Dijkstra (graph is tiny, a linear scan is fine)
  const dist = new Map<string, number>([["__s", 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  while (true) {
    let cur: string | null = null;
    let best = Infinity;
    for (const [k, d] of dist) if (!done.has(k) && d < best) [cur, best] = [k, d];
    if (cur === null || cur === "__e") break;
    done.add(cur);
    for (const { to: n, w } of adj.get(cur) ?? []) {
      const nd = best + w;
      if (nd < (dist.get(n) ?? Infinity)) {
        dist.set(n, nd);
        prev.set(n, cur);
      }
    }
  }
  const roadLen = dist.get("__e");
  if (roadLen === undefined) return [from, to];
  const total = s.d + roadLen + e.d;
  if (total > direct * 2.2 && direct < 120) return [from, to];

  const path: Pt[] = [];
  for (let k: string | undefined = "__e"; k; k = prev.get(k)) path.unshift(pos[k]);
  return [from, ...path, to].filter((p, i, arr) => i === 0 || distU(p, arr[i - 1]) > 0.5);
}

export const pathLength = (pts: Pt[]) => pts.reduce((sum, p, i) => (i ? sum + distU(pts[i - 1], p) : 0), 0);

/** The route point to head for next: the first point at least `ahead` units along the path. */
export function nextTarget(pts: Pt[], ahead = 12): Pt {
  for (let i = 1; i < pts.length; i++) if (distU(pts[0], pts[i]) > ahead) return pts[i];
  return pts[pts.length - 1];
}

/** Point `d` units along a path. */
export function pointAlong(pts: Pt[], d: number): Pt {
  let left = d;
  for (let i = 1; i < pts.length; i++) {
    const seg = distU(pts[i - 1], pts[i]);
    if (left <= seg) {
      const t = left / (seg || 1);
      return [pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1])];
    }
    left -= seg;
  }
  return pts[pts.length - 1];
}

/* ---------- route progress and turns (ETA, off-route, voice guide) ---------- */

/** Where a point sits on a path: nearest segment, distance along the path there, and how far off it is. */
export function progressOn(pts: Pt[], p: Pt): { seg: number; along: number; off: number; total: number; cum: number[] } {
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + distU(pts[i - 1], pts[i]));
  let best = { seg: 0, along: 0, off: pts.length ? distU(p, pts[0]) : 0 };
  for (let i = 1; i < pts.length; i++) {
    const { pt, t } = project(p, pts[i - 1], pts[i]);
    const off = distU(p, pt);
    if (off < best.off - 1e-6) best = { seg: i - 1, along: cum[i - 1] + t * (cum[i] - cum[i - 1]), off };
  }
  return { ...best, total: cum[cum.length - 1] ?? 0, cum };
}

export interface Turn {
  /** Index of the corner in the path. */
  i: number;
  dir: "left" | "right";
  /** Distance along the path to the corner, in map units. */
  at: number;
}

/** Corners of a path where the walker has to turn (30° or more). */
export function turnsOf(pts: Pt[]): Turn[] {
  const out: Turn[] = [];
  let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    at += distU(pts[i - 1], pts[i]);
    const a = bearing(pts[i - 1], pts[i]);
    const b = bearing(pts[i], pts[i + 1]);
    const t = ((b - a + 540) % 360) - 180;
    if (Math.abs(t) >= 30) out.push({ i, dir: t < 0 ? "left" : "right", at });
  }
  return out;
}

/** Voice guide copy. {n} = metres, {place} = destination, {dist}/{min} = distance and minutes. */
export const GUIDE_T = {
  intro: { en: "Let's go to {place}. {dist}, about {min} minutes walking.", ar: "هيا بنا إلى {place}. المسافة {dist}، حوالي {min} دقائق مشياً." },
  soonLeft: { en: "In {n} metres, turn left.", ar: "بعد {n} متر، انعطف يساراً." },
  soonRight: { en: "In {n} metres, turn right.", ar: "بعد {n} متر، انعطف يميناً." },
  nowLeft: { en: "Now turn left.", ar: "الآن انعطف يساراً." },
  nowRight: { en: "Now turn right.", ar: "الآن انعطف يميناً." },
  arrived: { en: "You have arrived at {place}.", ar: "لقد وصلت إلى {place}." },
  offRoute: { en: "You're off the route. Finding a new way.", ar: "لقد خرجت عن المسار. أبحث لك عن طريق جديد." },
  hello: { en: "Hi, I'm Abdullah! Pick a place and I'll guide you there.", ar: "أهلاً، أنا عبدالله! اختر مكاناً وسأرشدك إليه." },
  name: { en: "Abdullah", ar: "عبدالله" },
  mute: { en: "Mute Abdullah", ar: "كتم صوت عبدالله" },
  unmute: { en: "Unmute Abdullah", ar: "تشغيل صوت عبدالله" },
  hide: { en: "Hide Abdullah", ar: "إخفاء عبدالله" },
  show: { en: "Show Abdullah", ar: "إظهار عبدالله" },
  noVoice: { en: "Sound unavailable, showing captions", ar: "الصوت غير متاح، تظهر الترجمة النصية" },
  minLeft: { en: "min left", ar: "د متبقية" },
  offNotice: { en: "Off route, finding a new way…", ar: "خارج المسار، جارٍ إيجاد طريق جديد…" },
  view3d: { en: "Tilted view", ar: "عرض مائل" },
  view2d: { en: "Flat map", ar: "خريطة مسطحة" },
  arriveBy: { en: "arrive", ar: "الوصول" },
} satisfies Record<string, L>;

/* ---------- 3D scenery for the tilted view (decorative, approximate) ---------- */

/** Sand dunes: centre, radius, height (map units). Moreeb Dune rises north of the Grand Stand. */
export const dunes: { at: Pt; r: number; h: number }[] = [
  { at: [770, 140], r: 75, h: 55 },
  { at: [640, 120], r: 45, h: 22 },
  { at: [880, 150], r: 50, h: 26 },
  { at: [100, 230], r: 60, h: 24 },
  { at: [80, 120], r: 45, h: 18 },
  { at: [470, 40], r: 40, h: 16 },
  { at: [600, 220], r: 28, h: 10 },
  { at: [140, 520], r: 50, h: 18 },
  { at: [470, 520], r: 40, h: 14 },
  { at: [990, 470], r: 45, h: 20 },
  { at: [-60, 330], r: 70, h: 30 },
  { at: [1080, 260], r: 80, h: 34 },
  { at: [500, -70], r: 80, h: 32 },
  { at: [300, 600], r: 70, h: 28 },
  { at: [760, 600], r: 80, h: 30 },
];
