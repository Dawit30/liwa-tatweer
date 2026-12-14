import type { L, Lang } from "./data";

/** UI copy in English and Arabic. Keep keys grouped by screen. */
export const dict = {
  // shared
  sampleData: { en: "Sample data", ar: "بيانات تجريبية" },
  back: { en: "Back", ar: "رجوع" },
  cart: { en: "Your order", ar: "طلبك" },
  aed: { en: "AED", ar: "درهم" },
  kmFromLiwa: { en: "km from Liwa", ar: "كم من ليوا" },
  per: { en: "per", ar: "لكل" },
  free: { en: "Free", ar: "مجاناً" },
  linkCopied: { en: "Link copied", ar: "تم نسخ الرابط" },
  shareFailed: { en: "Couldn't share. Copy the address bar instead.", ar: "تعذّرت المشاركة. انسخ الرابط من شريط العنوان." },

  // nav
  navHome: { en: "Home", ar: "الرئيسية" },
  navFarms: { en: "Farms", ar: "المزارع" },
  navOrders: { en: "Orders", ar: "طلباتي" },
  navFarmer: { en: "Farmer", ar: "للمزارعين" },

  // home
  eyebrow: { en: "Al Dhafra · Liwa Oasis", ar: "الظفرة · واحة ليوا" },
  heroTitle: { en: "Fresh from Al Dhafra's farms to your camp", ar: "طازج من مزارع الظفرة إلى مخيمك" },
  exploreFarms: { en: "Explore local farms", ar: "استكشف المزارع المحلية" },
  seeAvailable: { en: "See what's available", ar: "شاهد المتوفر الآن" },
  hubOpen: { en: "Pickup hub open daily", ar: "مركز الاستلام مفتوح يومياً" },
  howItWorks: { en: "How LIWA works", ar: "كيف تعمل ليوا" },
  step1: { en: "Pre-order", ar: "اطلب مسبقاً" },
  step1p: { en: "Browse small farms across Al Dhafra and order before you reach camp.", ar: "تصفّح المزارع الصغيرة في الظفرة واطلب قبل وصولك إلى المخيم." },
  step2: { en: "Pick up at the hub", ar: "استلم من المركز" },
  step2p: { en: "Show your QR code at the LIWA Pickup Hub near the camping area.", ar: "اعرض رمز QR في مركز استلام ليوا بالقرب من منطقة التخييم." },
  step3: { en: "Stay connected", ar: "ابقَ على تواصل" },
  step3p: { en: "Follow the farms you love and reorder after the festival ends.", ar: "تابع المزارع التي تحبها واطلب مجدداً بعد انتهاء المهرجان." },
  featuredFarms: { en: "Featured farms", ar: "مزارع مميزة" },
  seeAll: { en: "See all", ar: "عرض الكل" },
  popularProducts: { en: "Popular products", ar: "منتجات رائجة" },
  tagline1: { en: "Discover locally. Order directly.", ar: "اكتشف محلياً. اطلب مباشرة." },
  tagline2: { en: "Collect conveniently. Stay connected.", ar: "استلم بسهولة. ابقَ على تواصل." },
  areYouFarmer: { en: "Are you a farmer?", ar: "هل أنت مزارع؟" },
  farmerCta: { en: "List your harvest with a voice note. No app to learn.", ar: "اعرض محصولك برسالة صوتية. دون تطبيق تتعلمه." },
  tryAssistant: { en: "Try the farmer assistant", ar: "جرّب مساعد المزارع" },

  // explore
  exploreTitle: { en: "Local farms", ar: "المزارع المحلية" },
  searchPh: { en: "Search farms or products", ar: "ابحث عن مزرعة أو منتج" },
  fAll: { en: "All", ar: "الكل" },
  fDates: { en: "Dates", ar: "تمور" },
  fHoney: { en: "Honey", ar: "عسل" },
  fVeg: { en: "Vegetables", ar: "خضار" },
  fNow: { en: "Available now", ar: "متوفر الآن" },
  farmsCount: { en: "farms", ar: "مزارع" },
  farmCount1: { en: "farm", ar: "مزرعة" },
  noMatch: { en: "No farms match your filters", ar: "لا توجد مزارع تطابق بحثك" },
  noMatchP: { en: "Try another word or clear the filters.", ar: "جرّب كلمة أخرى أو امسح عوامل التصفية." },
  clearFilters: { en: "Clear filters", ar: "مسح التصفية" },
  matches: { en: "Matches", ar: "نتائج" },
  readyNow: { en: "Ready at the hub now", ar: "جاهز في المركز الآن" },
  products: { en: "products", ar: "منتجات" },

  // farm
  farm: { en: "Farm", ar: "المزرعة" },
  visited: { en: "Visited by our team", ar: "زارها فريقنا" },
  harvestShown: { en: "Harvest date shown", ar: "تاريخ القطف ظاهر" },
  follow: { en: "＋ Follow this farm", ar: "＋ تابع المزرعة" },
  following: { en: "✓ Following", ar: "✓ تتابعها" },
  share: { en: "Share", ar: "مشاركة" },
  meetFarmer: { en: "Meet the farmer", ar: "تعرّف على المزارع" },
  knownFor: { en: "Known for", ar: "تشتهر بـ" },
  fromFarm: { en: "From this farm", ar: "من هذه المزرعة" },
  farmNotFound: { en: "We couldn't find that farm", ar: "لم نجد هذه المزرعة" },

  // product
  product: { en: "Product", ar: "المنتج" },
  available: { en: "available", ar: "متوفر" },
  bulkPrices: { en: "Bulk prices", ar: "أسعار الكميات" },
  freshness: { en: "Freshness", ar: "النضارة" },
  bundleSuggestion: { en: "Bundle suggestion", ar: "اقتراح صندوق" },
  addBox: { en: "＋ Add box", ar: "＋ أضف الصندوق" },
  boxAdded: { en: "✓ Added", ar: "✓ أُضيف" },
  addToOrder: { en: "Add to order", ar: "أضف إلى الطلب" },
  updateOrder: { en: "Update order", ar: "حدّث الطلب" },
  maxReached: { en: "Max per order", ar: "الحد الأقصى للطلب" },
  less: { en: "Less", ar: "أقل" },
  more: { en: "More", ar: "أكثر" },

  // checkout
  checkout: { en: "Checkout", ar: "إتمام الطلب" },
  yourOrder: { en: "Your order", ar: "طلبك" },
  remove: { en: "Remove", ar: "إزالة" },
  hubPickup: { en: "Hub pickup", ar: "الاستلام من المركز" },
  total: { en: "Total", ar: "المجموع" },
  emptyCart: { en: "Your order is empty", ar: "طلبك فارغ" },
  emptyCartP: { en: "Add dates, honey or greens from a farm to get started.", ar: "أضف تموراً أو عسلاً أو خضاراً من إحدى المزارع للبدء." },
  yourDetails: { en: "Your details", ar: "بياناتك" },
  name: { en: "Name", ar: "الاسم" },
  mobile: { en: "Mobile number", ar: "رقم الجوال" },
  nameErr: { en: "Please enter your name (at least 2 letters).", ar: "يرجى إدخال اسمك (حرفان على الأقل)." },
  mobileErr: { en: "Enter a UAE mobile number, e.g. +971 50 123 4567.", ar: "أدخل رقم جوال إماراتي، مثل ‎+971 50 123 4567." },
  pickup: { en: "Pickup", ar: "الاستلام" },
  pickupTime: { en: "Pickup time", ar: "وقت الاستلام" },
  freePickup: { en: "Free pickup", ar: "استلام مجاني" },
  payment: { en: "Payment", ar: "الدفع" },
  payOnline: { en: "Pay online", ar: "ادفع إلكترونياً" },
  payOnlineP: { en: "Card payment now · no real charge in this demo", ar: "دفع بالبطاقة الآن · لا خصم فعلي في هذا العرض" },
  testMode: { en: "Test mode", ar: "وضع تجريبي" },
  payHub: { en: "Pay at the hub", ar: "ادفع في المركز" },
  payHubP: { en: "Pay when you collect", ar: "ادفع عند الاستلام" },
  card: { en: "Card", ar: "بطاقة" },
  nfc: { en: "NFC tap", ar: "دفع لاتلامسي" },
  cash: { en: "Cash", ar: "نقداً" },
  placeOrder: { en: "Place order", ar: "أكّد الطلب" },
  fixErrors: { en: "Please check your details above.", ar: "يرجى مراجعة بياناتك أعلاه." },

  // order
  orderConfirmed: { en: "Order confirmed", ar: "تم تأكيد الطلب" },
  orderPlaced: { en: "Your order is placed", ar: "تم إرسال طلبك" },
  showCode: { en: "Show this code at the hub to collect.", ar: "اعرض هذا الرمز في المركز للاستلام." },
  orderId: { en: "Order ID", ar: "رقم الطلب" },
  time: { en: "Time", ar: "الوقت" },
  paidOnline: { en: "Paid online · Test mode", ar: "مدفوع إلكترونياً · وضع تجريبي" },
  toPayHub: { en: "To pay at the hub", ar: "الدفع في المركز" },
  paidHub: { en: "Paid at the hub", ar: "دُفع في المركز" },
  orderStatus: { en: "Order status", ar: "حالة الطلب" },
  stPlaced: { en: "Placed", ar: "تم الطلب" },
  stConfirmed: { en: "Confirmed by farmer", ar: "أكّده المزارع" },
  stReady: { en: "Ready for pickup", ar: "جاهز للاستلام" },
  stCollected: { en: "Collected", ar: "تم الاستلام" },
  simulateNext: { en: "Simulate next status", ar: "حاكِ الحالة التالية" },
  demoOnly: { en: "Demo button: in the live app the farmer and hub update this.", ar: "زر تجريبي: في التطبيق الفعلي يحدّث المزارع والمركز هذه الحالة." },
  allDone: { en: "Collected · enjoy your camp!", ar: "تم الاستلام · استمتع بمخيمك!" },
  items: { en: "Items", ar: "المنتجات" },
  keepShopping: { en: "Order more from local farms", ar: "اطلب المزيد من المزارع المحلية" },
  orderNotFound: { en: "We couldn't find this order", ar: "لم نجد هذا الطلب" },
  orderNotFoundP: { en: "Orders are saved on this device. It may have been placed on another phone.", ar: "تُحفظ الطلبات على هذا الجهاز. ربما تم الطلب من هاتف آخر." },
  seeOrders: { en: "See my orders", ar: "عرض طلباتي" },

  // orders
  myOrders: { en: "My orders", ar: "طلباتي" },
  noOrders: { en: "No orders yet", ar: "لا توجد طلبات بعد" },
  noOrdersP: { en: "Pre-order from a farm and your pickup code will appear here.", ar: "اطلب مسبقاً من مزرعة وسيظهر رمز الاستلام هنا." },
  followedFarms: { en: "Farms you follow", ar: "مزارع تتابعها" },
  noFollows: { en: "Follow a farm to reorder after the festival.", ar: "تابع مزرعة لتطلب منها بعد المهرجان." },
  reorder: { en: "Order again", ar: "اطلب مجدداً" },

  // assistant
  assistantName: { en: "LIWA Assistant", ar: "مساعد ليوا" },
  assistantSub: { en: "Listing helper for farmers · online", ar: "مساعد عرض المنتجات للمزارعين · متصل" },
  today: { en: "Today", ar: "اليوم" },
  message: { en: "Message", ar: "رسالة" },
  recording: { en: "Recording… tap to send", ar: "جارٍ التسجيل… اضغط للإرسال" },
  restartDemo: { en: "Restart demo chat", ar: "أعد بدء المحادثة" },
  backToApp: { en: "Back to LIWA", ar: "العودة إلى ليوا" },
  send: { en: "Send", ar: "إرسال" },
  attach: { en: "Add photo", ar: "أضف صورة" },
  menu: { en: "Menu", ar: "القائمة" },
  mic: { en: "Record voice note", ar: "سجّل رسالة صوتية" },
  play: { en: "Play voice note", ar: "شغّل الرسالة الصوتية" },

  // entry + auth + profile
  welcomeTag: { en: "Fresh from Al Dhafra farms to your camp.", ar: "طازج من مزارع الظفرة إلى مخيمك." },
  startVisitor: { en: "Start as a Visitor", ar: "ابدأ كزائر" },
  startVisitorP: { en: "Pre-order from local farms and pick up at the festival hub.", ar: "اطلب مسبقاً من المزارع المحلية واستلم من مركز المهرجان." },
  startFarmer: { en: "Start as a Farmer", ar: "ابدأ كمزارع" },
  startFarmerP: { en: "Sell your harvest to festival visitors.", ar: "بِع محصولك لزوار المهرجان." },
  farmerTitle: { en: "Farmers use Telegram", ar: "المزارعون يستخدمون تيليجرام" },
  farmerExplain: { en: "Farmers manage their farm, products and orders through our Telegram bot.", ar: "يدير المزارعون مزرعتهم ومنتجاتهم وطلباتهم عبر بوت تيليجرام." },
  farmerNoLogin: { en: "No app account needed. Open the bot, tap Start and follow the steps.", ar: "لا حاجة لحساب في التطبيق. افتح البوت واضغط ابدأ واتبع الخطوات." },
  openBot: { en: "Open Telegram Bot", ar: "افتح بوت تيليجرام" },
  botMissing: { en: "The bot link isn't set up yet.", ar: "رابط البوت غير مُعدّ بعد." },
  imVisitor: { en: "I'm a visitor", ar: "أنا زائر" },
  signIn: { en: "Sign in", ar: "تسجيل الدخول" },
  signUp: { en: "Create account", ar: "إنشاء حساب" },
  email: { en: "Email", ar: "البريد الإلكتروني" },
  password: { en: "Password", ar: "كلمة المرور" },
  newPassword: { en: "New password", ar: "كلمة مرور جديدة" },
  fullName: { en: "Full name", ar: "الاسم الكامل" },
  haveAccount: { en: "Already have an account?", ar: "لديك حساب؟" },
  noAccount: { en: "New to LIWA?", ar: "جديد في ليوا؟" },
  forgotPassword: { en: "Forgot password?", ar: "نسيت كلمة المرور؟" },
  resetTitle: { en: "Reset your password", ar: "إعادة تعيين كلمة المرور" },
  sendLink: { en: "Send reset link", ar: "أرسل رابط إعادة التعيين" },
  backToSignIn: { en: "Back to sign in", ar: "العودة لتسجيل الدخول" },
  withGoogle: { en: "Continue with Google", ar: "المتابعة عبر Google" },
  or: { en: "or", ar: "أو" },
  checkEmail: { en: "Check your email", ar: "تحقق من بريدك" },
  confirmSent: { en: "We sent a confirmation link to {email}. Open it on this phone to finish signing up.", ar: "أرسلنا رابط تأكيد إلى {email}. افتحه على هذا الهاتف لإكمال التسجيل." },
  resetSent: { en: "If {email} has an account, a reset link is on its way.", ar: "إذا كان لـ {email} حساب، فرابط إعادة التعيين في الطريق." },
  emailErr: { en: "Enter a valid email.", ar: "أدخل بريداً صحيحاً." },
  passwordErr: { en: "Use at least 8 characters.", ar: "استخدم ٨ أحرف على الأقل." },
  linkErr: { en: "That link has expired or was already used. Try again.", ar: "انتهت صلاحية الرابط أو استُخدم. حاول مجدداً." },
  savePassword: { en: "Save password", ar: "احفظ كلمة المرور" },
  passwordSaved: { en: "Password updated", ar: "تم تحديث كلمة المرور" },
  pleaseWait: { en: "Please wait…", ar: "يرجى الانتظار…" },
  navProfile: { en: "Profile", ar: "حسابي" },
  profile: { en: "Your profile", ar: "حسابك" },
  language: { en: "Language", ar: "اللغة" },
  save: { en: "Save", ar: "حفظ" },
  saved: { en: "Saved", ar: "تم الحفظ" },
  signOut: { en: "Sign out", ar: "تسجيل الخروج" },
  syncErr: { en: "Couldn't reach the server. Check your connection and try again.", ar: "تعذّر الاتصال بالخادم. تحقق من الاتصال وحاول مجدداً." },

  // misc
  offlineTitle: { en: "You're offline", ar: "أنت غير متصل" },
  offlineP: { en: "This page hasn't been saved yet. Pages you've opened before still work without a connection.", ar: "لم تُحفظ هذه الصفحة بعد. الصفحات التي فتحتها سابقاً تعمل دون اتصال." },
  tryAgain: { en: "Try again", ar: "حاول مجدداً" },
  goHome: { en: "Go to home", ar: "إلى الرئيسية" },
  notFound: { en: "This page doesn't exist", ar: "هذه الصفحة غير موجودة" },
  notFoundP: { en: "The link may be old. Head home or browse the farms.", ar: "ربما الرابط قديم. عد إلى الرئيسية أو تصفّح المزارع." },
  installHint: { en: "Best on your phone: open this page and choose “Add to Home Screen”.", ar: "الأفضل على هاتفك: افتح الصفحة واختر «إضافة إلى الشاشة الرئيسية»." },
} satisfies Record<string, L>;

export type DictKey = keyof typeof dict;

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Western digits → Arabic-Indic digits. */
export const arDigits = (s: string | number) => String(s).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);

/** Arabic-Indic / Persian digits → Western digits. */
export const westDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

/** Formats a number in the current language. */
export const num = (n: number, lang: Lang) => (lang === "ar" ? arDigits(n) : String(n));

/** "AED 40" or "٤٠ درهم". */
export const money = (n: number, lang: Lang) => (lang === "ar" ? `${arDigits(n)} درهم` : `AED ${n}`);
