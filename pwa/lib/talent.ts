
/**
 * Hayyak Talent: book a local translator or photographer.
 * Self-contained: sample providers, copy and the visitor's bookings live here,
 * so the feature adds no keys to the shared dictionary or the main store.
 */

import type { L, Lang } from "./data";
import { getPoi } from "./festivalMap";
import { arDigits } from "./i18n";

/* ---------- providers (fictional sample data) ---------- */

export type TalentRole = "translator" | "photographer";
export type LangCode = "ar" | "en" | "ur" | "hi" | "ml" | "tl" | "fr" | "ru" | "zh";

export interface Provider {
  id: string;
  role: TalentRole;
  name: L;
  initials: string;
  /** Avatar background (and fallback tile when the photo can't load). */
  color: string;
  /** Fictional AI-generated portrait in public/talent/. */
  photo?: string;
  languages: LangCode[];
  pricePerHour: number;
  rating: number;
  reviews: number;
  years: number;
  bio: L;
  /** Festival places (ids from the festival map) where they usually meet visitors. */
  meetAt: string[];
  /** What they offer, shown as chips. */
  offers: L[];
}

export const LANG_NAME: Record<LangCode, L> = {
  ar: { en: "Arabic", ar: "العربية" },
  en: { en: "English", ar: "الإنجليزية" },
  ur: { en: "Urdu", ar: "الأردية" },
  hi: { en: "Hindi", ar: "الهندية" },
  ml: { en: "Malayalam", ar: "المالايالامية" },
  tl: { en: "Tagalog", ar: "التاغالوغية" },
  fr: { en: "French", ar: "الفرنسية" },
  ru: { en: "Russian", ar: "الروسية" },
  zh: { en: "Chinese", ar: "الصينية" },
};

export const providers: Provider[] = [
  {
    id: "salem-translator",
    photo: "/talent/salem-translator.jpg",
    role: "translator",
    name: { en: "Salem A.", ar: "سالم ع." },
    initials: "SA",
    color: "#3E6B48",
    languages: ["ar", "en", "ur"],
    pricePerHour: 80,
    rating: 4.9,
    reviews: 38,
    years: 6,
    bio: {
      en: "Born in Liwa. I help visitors talk with farmers, camp hosts and market sellers, and explain the customs behind what you see.",
      ar: "من مواليد ليوا. أساعد الزوار في التحدث مع المزارعين ومضيفي المخيمات والبائعين، وأشرح العادات وراء ما تراه.",
    },
    meetAt: ["souk", "heritage", "hub"],
    offers: [
      { en: "Market & farm visits", ar: "زيارات السوق والمزارع" },
      { en: "Event interpreting", ar: "ترجمة فورية في الفعاليات" },
    ],
  },
  {
    id: "mariam-translator",
    photo: "/talent/mariam-translator.jpg",
    role: "translator",
    name: { en: "Mariam H.", ar: "مريم ح." },
    initials: "MH",
    color: "#BF6440",
    languages: ["ar", "en", "fr"],
    pricePerHour: 95,
    rating: 4.8,
    reviews: 24,
    years: 4,
    bio: {
      en: "University student in Abu Dhabi. Friendly help for families: menus, directions, festival shows and heritage talks.",
      ar: "طالبة جامعية في أبوظبي. أساعد العائلات بلطف: القوائم والاتجاهات وعروض المهرجان وجلسات التراث.",
    },
    meetAt: ["family", "liwa-village", "heritage"],
    offers: [
      { en: "Family visits", ar: "زيارات عائلية" },
      { en: "Heritage village tours", ar: "جولات القرية التراثية" },
    ],
  },
  {
    id: "rashid-translator",
    photo: "/talent/rashid-translator.jpg",
    role: "translator",
    name: { en: "Rashid K.", ar: "راشد ك." },
    initials: "RK",
    color: "#6B5B3E",
    languages: ["ar", "en", "hi", "ml"],
    pricePerHour: 70,
    rating: 4.7,
    reviews: 19,
    years: 8,
    bio: {
      en: "Grew up between Liwa and Kerala. Good at the busy moments: car showrooms, garages and service desks.",
      ar: "نشأت بين ليوا وكيرالا. أساعدك في الأماكن المزدحمة: معارض السيارات والورش ومكاتب الخدمات.",
    },
    meetAt: ["showrooms", "garages", "service-area"],
    offers: [
      { en: "Car & service help", ar: "مساعدة في السيارات والخدمات" },
      { en: "Phone calls for you", ar: "مكالمات نيابة عنك" },
    ],
  },
  {
    id: "noura-photographer",
    role: "photographer",
    name: { en: "Noura S.", ar: "نورة س." },
    initials: "NS",
    color: "#8A6510",
    languages: ["ar", "en"],
    pricePerHour: 250,
    rating: 5.0,
    reviews: 41,
    years: 7,
    bio: {
      en: "Golden-hour portraits on the dunes of Moreeb. Edited photos sent to your phone within 48 hours.",
      ar: "صور شخصية وقت الغروب على كثبان تل مرعب. أرسل الصور المعدلة إلى هاتفك خلال ٤٨ ساعة.",
    },
    meetAt: ["moreeb-park", "grand-stand", "liwa-walk"],
    offers: [
      { en: "Sunset portraits", ar: "صور الغروب" },
      { en: "Couples & friends", ar: "الأزواج والأصدقاء" },
    ],
  },
  {
    id: "khalid-photographer",
    role: "photographer",
    name: { en: "Khalid M.", ar: "خالد م." },
    initials: "KM",
    color: "#2C3520",
    languages: ["ar", "en", "ru"],
    pricePerHour: 200,
    rating: 4.8,
    reviews: 27,
    years: 5,
    bio: {
      en: "Action shots of dune bashing, drift shows and classic cars. Bring your crew, I bring the long lens.",
      ar: "لقطات الحركة للتطعيس واستعراضات الدريفت والسيارات الكلاسيكية. أحضر أصدقاءك وأنا أحضر العدسة.",
    },
    meetAt: ["drift", "classic-cars", "freestyle"],
    offers: [
      { en: "Motorsport action", ar: "لقطات رياضة السيارات" },
      { en: "Short video clips", ar: "مقاطع فيديو قصيرة" },
    ],
  },
  {
    id: "aisha-photographer",
    role: "photographer",
    name: { en: "Aisha R.", ar: "عائشة ر." },
    initials: "AR",
    color: "#5E7F86",
    languages: ["ar", "en", "tl", "zh"],
    pricePerHour: 180,
    rating: 4.9,
    reviews: 33,
    years: 3,
    bio: {
      en: "Relaxed family photos at camp and in the heritage village, with traditional props on request.",
      ar: "صور عائلية مريحة في المخيم والقرية التراثية، مع إكسسوارات تراثية عند الطلب.",
    },
    meetAt: ["heritage", "family", "camps-a"],
    offers: [
      { en: "Family shoots", ar: "جلسات تصوير عائلية" },
      { en: "Heritage costume photos", ar: "صور بالزي التراثي" },
    ],
  },
];

export const getProvider = (id: string) => providers.find((p) => p.id === id);
export const placeName = (id: string): L => getPoi(id)?.name ?? { en: id, ar: id };

/* ---------- copy ---------- */

export const TALENT_T = {
  homeTitle: { en: "Book a translator or photographer", ar: "احجز مترجماً أو مصوراً" },
  homeSub: { en: "Local people from Liwa, by the hour", ar: "أشخاص محليون من ليوا، بالساعة" },
  title: { en: "Book a local", ar: "احجز محلياً" },
  intro: {
    en: "Local translators and photographers who meet you at the festival.",
    ar: "مترجمون ومصورون محليون يلتقون بك في المهرجان.",
  },
  all: { en: "All", ar: "الكل" },
  translator: { en: "Translator", ar: "مترجم" },
  photographer: { en: "Photographer", ar: "مصور" },
  translators: { en: "Translators", ar: "مترجمون" },
  photographers: { en: "Photographers", ar: "مصورون" },
  language: { en: "Language", ar: "اللغة" },
  anyLanguage: { en: "Any language", ar: "أي لغة" },
  maxPrice: { en: "Max price", ar: "أقصى سعر" },
  anyPrice: { en: "Any price", ar: "أي سعر" },
  perHour: { en: "/ hour", ar: "/ ساعة" },
  reviews: { en: "reviews", ar: "تقييمات" },
  yearsExp: { en: "years local experience", ar: "سنوات خبرة محلية" },
  speaks: { en: "Speaks", ar: "يتحدث" },
  meetsAt: { en: "Usually meets at", ar: "يلتقي عادةً في" },
  offers: { en: "Offers", ar: "يقدّم" },
  about: { en: "About", ar: "نبذة" },
  none: { en: "No one matches these filters", ar: "لا يوجد من يطابق هذه الفلاتر" },
  noneP: { en: "Try another language or a higher price.", ar: "جرّب لغة أخرى أو سعراً أعلى." },
  clear: { en: "Clear filters", ar: "مسح الفلاتر" },
  bookNow: { en: "Book", ar: "احجز" },
  bookTitle: { en: "Book", ar: "احجز" },
  date: { en: "Date", ar: "التاريخ" },
  time: { en: "Start time", ar: "وقت البدء" },
  duration: { en: "Duration", ar: "المدة" },
  hours1: { en: "hour", ar: "ساعة" },
  hoursN: { en: "hours", ar: "ساعات" },
  meetPoint: { en: "Meeting point", ar: "مكان اللقاء" },
  meetPointP: {
    en: "Public festival places only, for everyone's safety.",
    ar: "أماكن عامة في المهرجان فقط، لسلامة الجميع.",
  },
  yourDetails: { en: "Your details", ar: "بياناتك" },
  note: { en: "Note for the provider (optional)", ar: "ملاحظة لمقدم الخدمة (اختياري)" },
  notePh: { en: "e.g. family of 4, we'd like sunset photos", ar: "مثال: عائلة من ٤ أشخاص، نريد صور الغروب" },
  payment: { en: "Payment", ar: "الدفع" },
  payInPerson: { en: "Pay in person after the service", ar: "الدفع شخصياً بعد الخدمة" },
  payInPersonP: { en: "Card or cash, straight to the provider.", ar: "بطاقة أو نقداً، مباشرة لمقدم الخدمة." },
  testMode: { en: "Test mode", ar: "وضع تجريبي" },
  total: { en: "Estimated total", ar: "المجموع التقديري" },
  send: { en: "Send booking request", ar: "أرسل طلب الحجز" },
  sending: { en: "Sending…", ar: "جارٍ الإرسال…" },
  pickTime: { en: "Choose a date and time", ar: "اختر التاريخ والوقت" },
  sent: { en: "Request sent", ar: "تم إرسال الطلب" },
  myBookings: { en: "My bookings", ar: "حجوزاتي" },
  noBookings: { en: "No bookings yet", ar: "لا توجد حجوزات بعد" },
  noBookingsP: { en: "Find a translator or photographer for your festival visit.", ar: "ابحث عن مترجم أو مصور لزيارتك للمهرجان." },
  findLocal: { en: "Find a local", ar: "ابحث عن شخص محلي" },
  booking: { en: "Booking", ar: "الحجز" },
  status: { en: "Booking status", ar: "حالة الحجز" },
  stPending: { en: "Pending", ar: "قيد الانتظار" },
  stAccepted: { en: "Accepted", ar: "مقبول" },
  stCompleted: { en: "Completed", ar: "مكتمل" },
  stDeclined: { en: "Declined", ar: "مرفوض" },
  stCancelled: { en: "Cancelled", ar: "ملغى" },
  pendingP: {
    en: "Waiting for the provider to accept. You'll see the answer here.",
    ar: "بانتظار قبول مقدم الخدمة. سترى الرد هنا.",
  },
  acceptedP: { en: "Confirmed. Meet at the place and time below.", ar: "تم التأكيد. نلتقي في المكان والوقت أدناه." },
  declinedP: { en: "The provider can't make it. Try someone else.", ar: "مقدم الخدمة غير متاح. جرّب شخصاً آخر." },
  cancelledP: { en: "You cancelled this booking.", ar: "لقد ألغيت هذا الحجز." },
  completedP: { en: "Hope you enjoyed it!", ar: "نتمنى أنك استمتعت!" },
  demoAccept: { en: "Demo: provider accepts", ar: "تجريبي: مقدم الخدمة يقبل" },
  demoDecline: { en: "Demo: provider declines", ar: "تجريبي: مقدم الخدمة يرفض" },
  demoComplete: { en: "Demo: mark as completed", ar: "تجريبي: تحديد كمكتمل" },
  demoNote: {
    en: "Demo only. Providers are sample profiles, so you simulate their answer here.",
    ar: "للعرض فقط. مقدمو الخدمة ملفات تجريبية، لذا تحاكي ردهم هنا.",
  },
  cancel: { en: "Cancel booking", ar: "إلغاء الحجز" },
  rate: { en: "Rate your experience", ar: "قيّم تجربتك" },
  thanks: { en: "Thanks for your rating", ar: "شكراً لتقييمك" },
  bookAgain: { en: "Book someone else", ar: "احجز شخصاً آخر" },
  openMap: { en: "Directions on the festival map", ar: "الاتجاهات على خريطة المهرجان" },
  when: { en: "When", ar: "الموعد" },
  where: { en: "Where", ar: "المكان" },
  who: { en: "Who", ar: "مع" },
  notFound: { en: "Booking not found on this device", ar: "الحجز غير موجود على هذا الجهاز" },
  inbox: { en: "Booking requests", ar: "طلبات الحجز" },
  inboxFor: { en: "Inbox for", ar: "صندوق طلبات" },
  inboxEmpty: { en: "No requests yet", ar: "لا توجد طلبات بعد" },
  inboxEmptyP: { en: "New bookings appear here. Keep this link private.", ar: "تظهر الحجوزات الجديدة هنا. احتفظ بهذا الرابط لنفسك." },
  inboxDenied: { en: "This inbox link isn't valid", ar: "رابط الطلبات غير صالح" },
  inboxDeniedP: { en: "Ask the Hayyak team for your personal link.", ar: "اطلب رابطك الخاص من فريق حياك." },
  refresh: { en: "Refresh", ar: "تحديث" },
  accept: { en: "Accept", ar: "قبول" },
  decline: { en: "Decline", ar: "رفض" },
  markDone: { en: "Mark as completed", ar: "تحديد كمكتمل" },
  call: { en: "Call", ar: "اتصال" },
  liveStatus: { en: "Live: the provider answers from their inbox.", ar: "مباشر: يرد مقدم الخدمة من صندوق طلباته." },
} satisfies Record<string, L>;

export const ROLE_LABEL: Record<TalentRole, L> = { translator: TALENT_T.translator, photographer: TALENT_T.photographer };

/* ---------- dates ---------- */

/** Festival runs 11 Dec 2026 – 2 Jan 2027 (lib/data.ts FESTIVAL). */
const FEST_START = new Date(2026, 11, 11);
const FEST_END = new Date(2027, 0, 2);

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Up to 7 bookable festival days, starting today (or the first festival day). */
export function bookableDays(now = new Date()): string[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = today > FEST_START ? today : FEST_START;
  const days: string[] = [];
  for (let d = new Date(start); d <= FEST_END && days.length < 7; d.setDate(d.getDate() + 1)) days.push(iso(d));
  // After the festival: still let the demo run on the next 7 days.
  if (!days.length) for (let d = new Date(today); days.length < 7; d.setDate(d.getDate() + 1)) days.push(iso(d));
  return days;
}

export const TIMES = ["09:00", "11:00", "14:00", "16:00", "18:00"];
export const DURATIONS = [1, 2, 3];

export function fmtDay(isoDay: string, lang: Lang) {
  const [y, m, d] = isoDay.split("-").map(Number);
  const s = new Date(y, m - 1, d).toLocaleDateString(lang === "ar" ? "ar-AE" : "en-GB", { weekday: "short", day: "numeric", month: "short" });
  return s;
}

export const fmtTime = (t: string, lang: Lang) => (lang === "ar" ? arDigits(t) : t);

/* ---------- bookings (this device only) ---------- */

export type BookingStatus = "pending" | "accepted" | "completed" | "declined" | "cancelled";

export interface TalentBooking {
  id: string;
  createdAt: string;
  providerId: string;
  day: string;
  time: string;
  hours: number;
  meetAt: string;
  name: string;
  phone: string;
  note: string;
  total: number;
  status: BookingStatus;
  rating?: number;
  /** Saved on the server, so the provider's inbox answers it (no demo buttons). */
  synced?: boolean;
}

export function newBookingId() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `TL-${mm}${dd}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export const STATUS_LABEL: Record<BookingStatus, L> = {
  pending: TALENT_T.stPending,
  accepted: TALENT_T.stAccepted,
  completed: TALENT_T.stCompleted,
  declined: TALENT_T.stDeclined,
  cancelled: TALENT_T.stCancelled,
};

/** Class for the existing `.st` status pill. */
export const STATUS_CLASS: Record<BookingStatus, string> = {
  pending: "st s2",
  accepted: "st s3",
  completed: "st s3",
  declined: "st",
  cancelled: "st",
};
