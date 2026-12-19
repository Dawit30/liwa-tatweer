"use client";

import "@/app/abdullah.css";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AbdullahFigure } from "@/components/Abdullah";
import { useGuideVoice } from "@/components/map/useGuideVoice";
import { cartCount, cartTotal, useStore } from "@/lib/store";

type L = { en: string; ar: string };
type Action = { label: string; href: string };
type Msg = { role: "user" | "guide"; text: string; actions?: Action[] };

const T = {
  name: { en: "Abdullah", ar: "عبدالله" },
  sub: { en: "Your Hayyak guide", ar: "مرشدك في حياك" },
  open: { en: "Ask Abdullah", ar: "اسأل عبدالله" },
  close: { en: "Close", ar: "إغلاق" },
  mute: { en: "Mute Abdullah", ar: "كتم صوت عبدالله" },
  unmute: { en: "Unmute Abdullah", ar: "تشغيل صوت عبدالله" },
  placeholder: { en: "Ask me anything about Hayyak…", ar: "اسألني أي شيء عن حياك…" },
  send: { en: "Send", ar: "إرسال" },
  mic: { en: "Speak", ar: "تحدّث" },
  listening: { en: "Listening…", ar: "أستمع…" },
  thinking: { en: "Abdullah is thinking…", ar: "عبدالله يفكّر…" },
  hello: {
    en: "Hi, I'm Abdullah! Ask me about farms, products, your orders, pickup, translators or any place at the festival.",
    ar: "أهلاً، أنا عبدالله! اسألني عن المزارع والمنتجات وطلباتك والاستلام والمترجمين أو أي مكان في المهرجان.",
  },
  offline: {
    en: "I can't reach my notes right now, but these pages should help.",
    ar: "لا أستطيع الوصول إلى معلوماتي الآن، لكن هذه الصفحات ستساعدك.",
  },
} satisfies Record<string, L>;

/** Per-page nudge and starter questions. First matching prefix wins. */
const PAGES: { match: RegExp; hint: L; ask: L[] }[] = [
  {
    match: /^\/checkout/,
    hint: { en: "Need help checking out?", ar: "تحتاج مساعدة في إتمام الطلب؟" },
    ask: [{ en: "Which pickup time is best?", ar: "أي وقت استلام أفضل؟" }, { en: "How do I pay?", ar: "كيف أدفع؟" }, { en: "Where is the pickup hub?", ar: "أين مركز الاستلام؟" }],
  },
  {
    match: /^\/orders\/./,
    hint: { en: "Questions about this order?", ar: "أسئلة عن هذا الطلب؟" },
    ask: [{ en: "When can I collect it?", ar: "متى أستلمه؟" }, { en: "Take me to the pickup hub", ar: "خذني إلى مركز الاستلام" }],
  },
  {
    match: /^\/orders/,
    hint: { en: "Want to check an order?", ar: "تريد متابعة طلب؟" },
    ask: [{ en: "Where is my order?", ar: "أين طلبي؟" }, { en: "Take me to the pickup hub", ar: "خذني إلى مركز الاستلام" }],
  },
  {
    match: /^\/products\//,
    hint: { en: "Questions about this product?", ar: "أسئلة عن هذا المنتج؟" },
    ask: [{ en: "When can I pick it up?", ar: "متى يمكنني استلامه؟" }, { en: "Is there a bulk price?", ar: "هل يوجد سعر للكميات؟" }, { en: "What goes well with it?", ar: "ماذا يناسبه أيضاً؟" }],
  },
  {
    match: /^\/farms\/./,
    hint: { en: "Want to know more about this farm?", ar: "تريد معرفة المزيد عن هذه المزرعة؟" },
    ask: [{ en: "What does this farm sell?", ar: "ماذا تبيع هذه المزرعة؟" }, { en: "What's ready now?", ar: "ما الجاهز الآن؟" }],
  },
  {
    match: /^\/farms/,
    hint: { en: "Want help choosing?", ar: "تريد مساعدة في الاختيار؟" },
    ask: [{ en: "Which farm has honey?", ar: "أي مزرعة لديها عسل؟" }, { en: "Best dates for my camp?", ar: "أفضل تمر لمخيمي؟" }],
  },
  {
    match: /^\/talent/,
    hint: { en: "Need a translator or photographer?", ar: "تحتاج مترجماً أو مصوراً؟" },
    ask: [{ en: "Who speaks Urdu?", ar: "من يتحدث الأردية؟" }, { en: "Find me a photographer", ar: "ابحث لي عن مصور" }],
  },
  {
    match: /^\/profile/,
    hint: { en: "Need anything?", ar: "تحتاج شيئاً؟" },
    ask: [{ en: "Show my bookings", ar: "اعرض حجوزاتي" }, { en: "Where is my order?", ar: "أين طلبي؟" }],
  },
  {
    match: /^\/$/,
    hint: { en: "Looking for something? Ask me.", ar: "تبحث عن شيء؟ اسألني." },
    ask: [{ en: "What's fresh today?", ar: "ما الطازج اليوم؟" }, { en: "Where is the Grand Arena?", ar: "أين جراند أرينا؟" }, { en: "Book a translator", ar: "احجز مترجماً" }],
  },
];

/** Works with no network or no AI key: keyword shortcuts to the right page. */
function offlineActions(q: string, lang: "en" | "ar"): Action[] {
  const s = q.toLowerCase();
  const pick: Action[] = [];
  const add = (label: L, href: string) => pick.push({ label: label[lang], href });
  if (/order|طلب/.test(s)) add({ en: "My orders", ar: "طلباتي" }, "/orders");
  if (/hub|pick ?up|collect|استلام|مركز/.test(s)) add({ en: "Pickup hub", ar: "مركز الاستلام" }, "/map?to=hub");
  if (/translat|photo|book|مترجم|مصور|حجز/.test(s)) add({ en: "Hayyak Talent", ar: "حياك للمواهب" }, "/talent");
  if (/map|where|direction|أين|خريطة/.test(s)) add({ en: "Festival map", ar: "خريطة المهرجان" }, "/map");
  if (/pay|checkout|cart|دفع|سلة/.test(s)) add({ en: "Checkout", ar: "الدفع" }, "/checkout");
  if (!pick.length || /date|honey|farm|fresh|تمر|عسل|مزرع|طازج/.test(s)) add({ en: "Explore farms", ar: "استكشف المزارع" }, "/farms");
  return pick.slice(0, 3);
}

/** First sentences that fit the voice limit (200 characters). */
function speakable(text: string) {
  if (text.length <= 195) return text;
  const cut = text.slice(0, 195);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "), cut.lastIndexOf("، "), cut.lastIndexOf("؟ "));
  return end > 40 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(" ")) + "…";
}

const MUTE_KEY = "liwa:abd:muted";
const CHAT_KEY = "liwa:abd:chat";

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

/**
 * Abdullah as a real-time guide on every visitor screen: a floating button with a page hint,
 * and a small chat that answers from Hayyak's real data (/api/guide), speaks in his ElevenLabs
 * voice (/api/tts, captions always shown) and offers "take me there" buttons.
 */
export function AbdullahGuide() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { lang, tr, cart, orders, hydrated } = useStore();
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<L | null>(null);
  const [listening, setListening] = useState(false);
  const voice = useGuideVoice(lang === "ar" ? "ar" : "en", muted);
  const list = useRef<HTMLDivElement>(null);
  const rec = useRef<Recognition | null>(null);
  const page = PAGES.find((p) => p.match.test(pathname));
  const raised = /^\/(products\/|checkout|talent\/(?!bookings))/.test(pathname);

  useEffect(() => {
    try {
      setMuted(localStorage.getItem(MUTE_KEY) === "1");
      const saved = sessionStorage.getItem(CHAT_KEY);
      if (saved) setMsgs(JSON.parse(saved));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_KEY, JSON.stringify(msgs.slice(-20)));
    } catch {
      /* ignore */
    }
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  // A short nudge on each page, once per page type per session.
  useEffect(() => {
    setHint(null);
    if (open || !page) return;
    const key = `liwa:abd:hint:${page.match.source}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      return;
    }
    const show = setTimeout(() => {
      setHint(page.hint);
      try {
        sessionStorage.setItem(key, "1");
      } catch {
        /* ignore */
      }
    }, 1500);
    const hide = setTimeout(() => setHint(null), 8000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [pathname, open]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try {
      localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  const openChat = () => {
    setHint(null);
    setOpen(true);
    if (!msgs.length) {
      const hello = tr(T.hello);
      setMsgs([{ role: "guide", text: hello }]);
      voice.say(speakable(hello), { interrupt: true, server: true });
    }
  };

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    const next: Msg[] = [...msgs, { role: "user", text: q }];
    setMsgs(next);
    setBusy(true);
    let reply: Msg;
    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          lang,
          turns: next.slice(-10).map(({ role, text }) => ({ role, text: text.slice(0, 500) })),
          state: {
            path: pathname,
            cart: { items: cartCount(cart), total: cartTotal(cart) },
            orders: (hydrated ? orders : []).slice(0, 10).map((o) => ({
              id: o.id,
              status: o.status,
              total: o.total,
              slotId: o.slotId,
              items: [...o.lines.map((l) => `${l.name.en} x${l.qty}`), ...(o.bundleQty ? [`Camp Box x${o.bundleQty}`] : [])].slice(0, 20),
            })),
          },
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const out = (await res.json()) as { reply: string; actions: Action[] };
      reply = { role: "guide", text: out.reply, actions: out.actions };
    } catch {
      reply = { role: "guide", text: tr(T.offline), actions: offlineActions(q, lang === "ar" ? "ar" : "en") };
    }
    setBusy(false);
    setMsgs((m) => [...m, reply]);
    voice.say(speakable(reply.text), { interrupt: true, server: true });
  }

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const listen = () => {
    if (listening) return rec.current?.stop();
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) return;
    const r = new SR();
    r.lang = lang === "ar" ? "ar-AE" : "en-US";
    r.interimResults = false;
    r.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? "";
      if (said) void ask(said);
    };
    r.onend = r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };
  const canListen = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  // The festival map has Abdullah built in as the walking guide.
  if (pathname.startsWith("/map")) return null;
  const dir = lang === "ar" ? "rtl" : "ltr";

  return (
    <>
      {open && (
        <section className={`abd-chat${raised ? " raised" : ""}`} dir={dir} aria-label={tr(T.name)}>
          <header>
            <div>
              <b>{tr(T.name)}</b>
              <small>{voice.speaking ? "● " : ""}{tr(T.sub)}</small>
            </div>
            <button onClick={toggleMute} aria-label={tr(muted ? T.unmute : T.mute)} title={tr(muted ? T.unmute : T.mute)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9h4l5-4v14l-5-4H4z" />
                {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
              </svg>
            </button>
            <button onClick={() => setOpen(false)} aria-label={tr(T.close)} title={tr(T.close)}>×</button>
          </header>
          <div className="abd-msgs" ref={list} aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={`abd-msg ${m.role}`}>
                <p>{m.text}</p>
                {!!m.actions?.length && (
                  <div className="abd-go">
                    {m.actions.map((a) => (
                      <button key={a.href} onClick={() => go(a.href)}>{a.label} →</button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="abd-msg guide typing"><p>{tr(T.thinking)}</p></div>}
            {!busy && page && msgs.length <= 1 && (
              <div className="abd-chips">
                {page.ask.map((q) => (
                  <button key={q.en} onClick={() => ask(tr(q))}>{tr(q)}</button>
                ))}
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
          >
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={tr(listening ? T.listening : T.placeholder)} maxLength={300} aria-label={tr(T.placeholder)} />
            {canListen && (
              <button type="button" className={`abd-mic${listening ? " on" : ""}`} onClick={listen} aria-label={tr(T.mic)} title={tr(T.mic)}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0014 0M12 18v3" />
                </svg>
              </button>
            )}
            <button type="submit" className="abd-send" disabled={!input.trim() || busy} aria-label={tr(T.send)} title={tr(T.send)}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={dir === "rtl" ? "M19 12H5M11 6l-6 6 6 6" : "M5 12h14M13 6l6 6-6 6"} />
              </svg>
            </button>
          </form>
        </section>
      )}
      {hint && !open && (
        <button className={`abd-hint${raised ? " raised" : ""}`} dir={dir} onClick={openChat}>
          {tr(hint)}
        </button>
      )}
      <div
        ref={voice.faceRef}
        className={`abd-fab${raised ? " raised" : ""}${voice.speaking ? " talking" : ""}${voice.lipsync ? " lipsync" : ""}${open ? " open" : ""}`}
        role="button"
        tabIndex={0}
        aria-label={tr(T.open)}
        aria-expanded={open}
        title={tr(T.open)}
        onClick={() => (open ? setOpen(false) : openChat())}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (open) setOpen(false);
            else openChat();
          }
        }}
      >
        <AbdullahFigure width={58} />
      </div>
    </>
  );
}
