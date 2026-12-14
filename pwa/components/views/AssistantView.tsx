"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { arDigits, westDigits } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { IconBack, IconDots, IconMic, IconPause, IconPlay, IconPlus, IconSend, Use } from "@/components/Art";

/* A simulated farmer chat (preview of the Telegram bot). Nothing is sent anywhere: replies are scripted (PRD §4). */

type Msg =
  | { id: number; from: "me"; kind: "voice"; secs: number }
  | { id: number; from: "me"; kind: "photo"; variant: 1 | 2 }
  | { id: number; from: "me" | "bot"; kind: "text"; ar?: string; en?: string; plain?: ReactNode; notif?: boolean }
  | { id: number; from: "bot"; kind: "readback"; price: number; qty: number; first: boolean }
  | { id: number; from: "bot"; kind: "listing"; price: number; qty: number }
  | { id: number; from: "bot"; kind: "notif"; price: number; kg: number };

type Phase = "confirm" | "awaitPrice" | "awaitQty" | "publishing" | "notified" | "confirmed" | "declined" | "cancelled";

const WAVE = [6, 10, 16, 22, 12, 8, 18, 24, 14, 9, 20, 16, 7, 12, 22, 18, 10, 6, 14, 20, 11, 8, 5, 9, 13, 7];
const START_PRICE = 40;
const START_QTY = 20;

let nextId = 1;
type NewMsg = Msg extends infer M ? (M extends Msg ? Omit<M, "id"> : never) : never;
const mk = (m: NewMsg): Msg => ({ ...m, id: nextId++ }) as Msg;

function initialMessages(): Msg[] {
  return [
    mk({ from: "me", kind: "voice", secs: 12 }),
    mk({ from: "me", kind: "photo", variant: 1 }),
    mk({ from: "me", kind: "photo", variant: 2 }),
    mk({ from: "bot", kind: "readback", price: START_PRICE, qty: START_QTY, first: true }),
  ];
}

const clock = (index: number) => `8:${String(2 + Math.floor(index / 2)).padStart(2, "0")}`;
const fmtSecs = (s: number) => `0:${String(Math.max(0, Math.round(s))).padStart(2, "0")}`;

function Photo({ variant }: { variant: 1 | 2 }) {
  if (variant === 1)
    return (
      <svg width="200" height="130" viewBox="0 0 200 130" aria-label="Photo of dates on the palm">
        <rect width="200" height="130" fill="#D9BE8C" />
        <g style={{ color: "#55704F" }}>
          <svg x="-20" y="-10" width="120" height="180"><use href="#palm" /></svg>
        </g>
        <g fill="#8A4B22">
          <circle cx="120" cy="60" r="7" />
          <circle cx="132" cy="66" r="7" />
          <circle cx="124" cy="74" r="7" />
          <circle cx="138" cy="78" r="7" />
          <circle cx="128" cy="86" r="7" />
          <circle cx="142" cy="92" r="6" />
        </g>
        <path d="M110 40 Q125 50 130 60" stroke="#C99A5B" strokeWidth="3" fill="none" />
      </svg>
    );
  return (
    <svg width="200" height="130" viewBox="0 0 200 130" aria-label="Photo of packed date trays">
      <rect width="200" height="130" fill="#EDE1CB" />
      <rect x="0" y="96" width="200" height="34" fill="#C8A878" />
      <rect x="24" y="52" width="70" height="48" rx="4" fill="#C99A5B" />
      <rect x="104" y="58" width="70" height="42" rx="4" fill="#B88A50" />
      <svg x="30" y="34" width="58" height="40"><use href="#dates" /></svg>
      <svg x="110" y="40" width="58" height="40"><use href="#dates" /></svg>
    </svg>
  );
}

export function AssistantView() {
  const { t } = useStore();
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [phase, setPhase] = useState<Phase>("confirm");
  const [price, setPrice] = useState(START_PRICE);
  const [qty, setQty] = useState(START_QTY);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState(false);
  const [recording, setRecording] = useState<number | null>(null); // start time
  const [recSecs, setRecSecs] = useState(0);
  const [playing, setPlaying] = useState<{ id: number; progress: number } | null>(null);

  const body = useRef<HTMLDivElement>(null);
  const autoStop = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopRef = useRef<(start: number) => void>(() => undefined);
  const router = useRouter();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      if (autoStop.current) clearTimeout(autoStop.current);
    },
    [],
  );

  // Keep the newest message in view.
  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing, phase]);

  const push = useCallback((...m: NewMsg[]) => setMessages((list) => [...list, ...m.map((x) => mk(x))]), []);

  /** Bot answers after a short "typing…" pause. */
  const reply = useCallback(
    (m: NewMsg | NewMsg[], ms = 700, after?: () => void) => {
      setTyping(true);
      later(() => {
        setTyping(false);
        push(...(Array.isArray(m) ? m : [m]));
        after?.();
      }, ms);
    },
    [later, push],
  );

  /* ---------- voice playback (animated waveform only) ---------- */
  useEffect(() => {
    if (!playing) return;
    const msg = messages.find((m) => m.id === playing.id);
    const secs = msg && msg.kind === "voice" ? msg.secs : 12;
    const step = 100 / (secs * 1000); // progress per 100 ms tick
    const iv = setInterval(() => {
      setPlaying((p) => {
        if (!p) return p;
        const progress = p.progress + step;
        return progress >= 1 ? null : { ...p, progress };
      });
    }, 100);
    return () => clearInterval(iv);
  }, [playing?.id, messages]);

  /* ---------- recording ---------- */
  useEffect(() => {
    if (recording === null) return;
    const iv = setInterval(() => setRecSecs((Date.now() - recording) / 1000), 200);
    return () => clearInterval(iv);
  }, [recording]);

  /* ---------- actions ---------- */

  const readback = (p: number, q: number) => reply({ from: "bot", kind: "readback", price: p, qty: q, first: false });

  const publish = () => {
    if (phase !== "confirm") return;
    setPhase("publishing");
    push({ from: "me", kind: "text", plain: <span className="ar">نعم، انشر</span> });
    reply({ from: "bot", kind: "listing", price, qty }, 700, () => {
      reply({ from: "bot", kind: "notif", price, kg: Math.min(12, qty) }, 1400, () => setPhase("notified"));
    });
  };

  const askPrice = () => {
    push({ from: "me", kind: "text", plain: "Change price" });
    reply({ from: "bot", kind: "text", ar: "أرسل السعر الجديد برسالة صوتية أو نصية.", en: "Send the new price as a voice note or text." }, 500, () => setPhase("awaitPrice"));
  };

  const askQty = () => {
    push({ from: "me", kind: "text", plain: "Change quantity" });
    reply({ from: "bot", kind: "text", ar: "كم كيلو متوفر لديك؟", en: "How many kg do you have available?" }, 500, () => setPhase("awaitQty"));
  };

  const cancel = () => {
    push({ from: "me", kind: "text", plain: "Cancel" });
    setPhase("cancelled");
    reply({ from: "bot", kind: "text", ar: "تم الإلغاء. لم يُنشر شيء.", en: "Cancelled. Nothing was published." }, 500);
  };

  const fulfil = (ok: boolean) => {
    setPhase(ok ? "confirmed" : "declined");
    push({ from: "me", kind: "text", plain: ok ? <><span className="ar">تأكيد</span> ✓</> : <span className="ar">لا أستطيع</span> });
    reply(
      ok
        ? { from: "bot", kind: "text", ar: "ممتاز! نراك في المركز قبل الساعة ٤ مساءً.", en: "Great, see you at the hub by 4 pm. Buyers have been notified." }
        : { from: "bot", kind: "text", ar: "لا مشكلة. سنبلغ المشترين ونعيد المبالغ المدفوعة.", en: "No problem. We'll tell the buyers and refund online payments." },
      500,
    );
  };

  const setNewPrice = (p: number) => {
    setPrice(p);
    setPhase("confirm");
    readback(p, qty);
  };
  const setNewQty = (q: number) => {
    setQty(q);
    setPhase("confirm");
    readback(price, q);
  };

  const restart = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (autoStop.current) clearTimeout(autoStop.current);
    autoStop.current = null;
    setMenu(false);
    setTyping(false);
    setPlaying(null);
    setRecording(null);
    setText("");
    setPrice(START_PRICE);
    setQty(START_QTY);
    setPhase("confirm");
    setMessages(initialMessages());
  };

  const help = () =>
    reply({
      from: "bot",
      kind: "text",
      ar: "أرسل رسالة صوتية فيها المنتج والكمية والسعر، وسأقرؤها لك قبل نشر أي شيء.",
      en: "Send a voice note with the product, quantity and price. I'll read it back before anything is published.",
    });

  const sendText = () => {
    const raw = text.trim();
    if (!raw || phase === "publishing") return;
    setText("");
    push({ from: "me", kind: "text", plain: raw });
    const s = westDigits(raw).toLowerCase();
    const n = Number(s.match(/\d+(?:\.\d+)?/)?.[0]);
    const has = (re: RegExp) => re.test(s) || re.test(raw);

    if (phase === "awaitPrice") {
      if (n >= 1 && n <= 1000) setNewPrice(Math.round(n));
      else reply({ from: "bot", kind: "text", ar: "أرسل السعر كرقم، مثلاً ٣٨.", en: "Please send the price as a number, e.g. 38." });
      return;
    }
    if (phase === "awaitQty") {
      if (n >= 1 && n <= 500) setNewQty(Math.round(n));
      else reply({ from: "bot", kind: "text", ar: "أرسل الكمية بالكيلو، مثلاً ٢٥.", en: "Please send the quantity in kg, e.g. 25." });
      return;
    }
    if (phase === "confirm") {
      if (has(/\b(yes|ok|okay|publish)\b|نعم|انشر/)) {
        // Remove the typed "yes" bubble duplication by publishing straight away.
        setPhase("publishing");
        reply({ from: "bot", kind: "listing", price, qty }, 700, () =>
          reply({ from: "bot", kind: "notif", price, kg: Math.min(12, qty) }, 1400, () => setPhase("notified")),
        );
        return;
      }
      if (has(/\bcancel\b|الغ|إلغ/)) {
        setPhase("cancelled");
        reply({ from: "bot", kind: "text", ar: "تم الإلغاء. لم يُنشر شيء.", en: "Cancelled. Nothing was published." });
        return;
      }
      if (n) {
        reply({ from: "bot", kind: "text", ar: "هل هذا السعر أم الكمية؟ اضغط «تغيير السعر» أو «تغيير الكمية».", en: "Is that the price or the quantity? Tap Change price or Change quantity." });
        return;
      }
      help();
      return;
    }
    if (phase === "notified") {
      if (has(/\b(yes|ok|confirm)\b|نعم|تأكيد|أكد/)) return fulfil(true);
      if (has(/\b(no|can't|cannot)\b|لا/)) return fulfil(false);
      reply({ from: "bot", kind: "text", ar: "هل ستحضر الطلبات؟ اضغط «تأكيد» أو «لا أستطيع».", en: "Will you bring the orders? Tap Confirm or Can't fulfil." });
      return;
    }
    help();
  };

  const toggleMic = () => {
    if (phase === "publishing") return;
    if (recording === null) {
      const start = Date.now();
      setRecSecs(0);
      setRecording(start);
      // Stop on its own after 6 seconds, like a short voice note.
      autoStop.current = setTimeout(() => stopRef.current(start), 6000);
      return;
    }
    stopRecording(recording);
  };

  const stopRecording = (start: number) => {
    if (autoStop.current) clearTimeout(autoStop.current);
    autoStop.current = null;
    setRecording(null);
    finishRecording(start);
  };
  // The auto-stop timer always calls the latest version, which sees the current phase.
  stopRef.current = stopRecording;

  const finishRecording = (start: number) => {
    const secs = Math.max(2, Math.min(59, Math.round((Date.now() - start) / 1000)));
    push({ from: "me", kind: "voice", secs });
    if (phase === "awaitPrice") {
      reply({ from: "bot", kind: "text", ar: "سمعت: ٣٨ درهم للكيلو.", en: "I heard: AED 38 per kg." }, 900, () => setNewPrice(38));
    } else if (phase === "awaitQty") {
      reply({ from: "bot", kind: "text", ar: "سمعت: ٢٥ كيلو.", en: "I heard: 25 kg." }, 900, () => setNewQty(25));
    } else if (phase === "confirm") {
      reply({ from: "bot", kind: "readback", price, qty, first: false }, 900);
    } else if (phase === "notified") {
      reply({ from: "bot", kind: "text", ar: "وصلت رسالتك. اضغط «تأكيد» أو «لا أستطيع» للرد على الطلبات.", en: "Got your voice note. Tap Confirm or Can't fulfil to answer the orders." }, 900);
    } else {
      reply({ from: "bot", kind: "text", ar: "وصلت رسالتك الصوتية. اضغط «ابدأ من جديد» لعرض منتج آخر.", en: "Voice note received. Tap Start again to list another product." }, 900);
    }
  };

  const addPhoto = () => {
    if (phase === "publishing") return;
    const last = [...messages].reverse().find((m) => m.kind === "photo");
    push({ from: "me", kind: "photo", variant: last && last.kind === "photo" && last.variant === 1 ? 2 : 1 });
    reply({ from: "bot", kind: "text", ar: "وصلت الصورة ✓ سأضيفها إلى منتجك.", en: "Photo received ✓ I'll add it to your listing." });
  };

  /* ---------- rendering ---------- */

  const renderMsg = (m: Msg, i: number) => {
    const time = <time>{clock(i)}</time>;
    switch (m.kind) {
      case "voice": {
        const active = playing?.id === m.id;
        const lit = active ? Math.floor(playing!.progress * WAVE.length) : -1;
        return (
          <div key={m.id} className="msg me">
            <div className="voice">
              <button className="pl" onClick={() => setPlaying(active ? null : { id: m.id, progress: 0 })} aria-label={t("play")}>
                {active ? <IconPause /> : <IconPlay />}
              </button>
              <div className={`wave${active ? "" : " idle"}`}>
                {WAVE.map((v, k) => (
                  <i key={k} className={k <= lit ? "on" : ""} style={{ height: v }} />
                ))}
              </div>
              <span style={{ fontSize: 12, color: "#5d6d58" }}>{fmtSecs(active ? m.secs * (1 - playing!.progress) : m.secs)}</span>
            </div>
            <div className="ar" dir="rtl" style={{ fontSize: 11, color: "#6b7a66", marginTop: 2 }}>
              رسالة صوتية
            </div>
            {time}
          </div>
        );
      }
      case "photo":
        return (
          <div key={m.id} className="msg me ph">
            <Photo variant={m.variant} />
            <time style={{ color: m.variant === 1 ? "#fff" : undefined }}>{clock(i)}</time>
          </div>
        );
      case "readback":
        return (
          <div key={m.id} className="msg bot" style={{ maxWidth: "88%" }}>
            <p className="ar" dir="rtl">{m.first ? "شكراً! هذا ما فهمته من رسالتك:" : "تم التحديث. هذا ما فهمته:"}</p>
            <div className="readback" dir="rtl">
              <p className="ar">
                {arDigits(m.qty)} كغ تمر خلاص بسعر {arDigits(m.price)} درهم للكيلو. هل هذا صحيح؟
              </p>
              <p className="sub">
                {m.qty} kg Khalas dates at AED {m.price}/kg. Is this correct?
              </p>
            </div>
            {time}
          </div>
        );
      case "listing":
        return (
          <div key={m.id} className="msg bot">
            <p className="ar" dir="rtl" style={{ fontWeight: 600 }}>
              تم نشر منتجك بالعربية والإنجليزية ✓
            </p>
            <p className="sub" style={{ fontWeight: 600, color: "var(--green)" }}>
              Your listing is live in Arabic and English
            </p>
            <Link href="/products/khalas-dates" className="minip">
              <div className="im">
                <Use id="dates" width={44} height={34} />
              </div>
              <div style={{ flex: 1 }}>
                <b style={{ fontSize: 13 }}>Khalas dates</b>{" "}
                <span className="ar" style={{ fontSize: 13, color: "var(--muted)" }}>
                  · تمر خلاص
                </span>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Nakhla Farm · {m.qty} kg</div>
                <b style={{ fontSize: 13, color: "var(--green)" }}>
                  AED {m.price} / kg · {arDigits(m.price)} درهم
                </b>
              </div>
            </Link>
            {time}
          </div>
        );
      case "notif":
        return (
          <div key={m.id} className="msg bot notif">
            <p className="ar" dir="rtl" style={{ fontWeight: 600 }}>
              🔔 لديك ٣ طلبات جديدة
            </p>
            <p className="ar" dir="rtl">
              تمر خلاص: {arDigits(m.kg)} كغ. {arDigits(m.kg * m.price)} درهم: ٢ مدفوعة إلكترونياً، ١ للدفع في المركز. يرجى إحضار {arDigits(m.kg)} كغ إلى المركز قبل الساعة ٤ مساءً.
            </p>
            <p className="sub">
              You have 3 new orders. Khalas dates: {m.kg} kg. AED {m.kg * m.price}: 2 paid online, 1 to pay at the hub. Please bring {m.kg} kg to the hub by 4 pm.
            </p>
            {time}
          </div>
        );
      case "text":
        return (
          <div key={m.id} className={`msg ${m.from === "me" ? "me" : "bot"}`}>
            {m.plain !== undefined && <span>{m.plain}</span>}
            {m.ar && (
              <p className="ar" dir="rtl">
                {m.ar}
              </p>
            )}
            {m.en && <p className="sub">{m.en}</p>}
            {time}
          </div>
        );
    }
  };

  const quick = (() => {
    if (typing) return null;
    switch (phase) {
      case "confirm":
        return (
          <div className="qr">
            <button className="pri" onClick={publish}>
              <span className="ar">نعم، انشر</span> / Yes, publish
            </button>
            <button onClick={askPrice}>Change price</button>
            <button onClick={askQty}>Change quantity</button>
            <button className="warn" onClick={cancel}>
              Cancel
            </button>
          </div>
        );
      case "awaitPrice":
        return (
          <div className="qr">
            {[38, 35].map((p) => (
              <button
                key={p}
                onClick={() => {
                  push({ from: "me", kind: "text", plain: `AED ${p}` });
                  setNewPrice(p);
                }}
              >
                AED {p} · <span className="ar">{arDigits(p)} درهم</span>
              </button>
            ))}
          </div>
        );
      case "awaitQty":
        return (
          <div className="qr">
            {[15, 25].map((q) => (
              <button
                key={q}
                onClick={() => {
                  push({ from: "me", kind: "text", plain: `${q} kg` });
                  setNewQty(q);
                }}
              >
                {q} kg · <span className="ar">{arDigits(q)} كغ</span>
              </button>
            ))}
          </div>
        );
      case "notified":
        return (
          <div className="qr">
            <button className="pri" onClick={() => fulfil(true)}>
              <span className="ar">تأكيد</span> / Confirm
            </button>
            <button className="warn" onClick={() => fulfil(false)}>
              <span className="ar">لا أستطيع</span> / Can&apos;t fulfil
            </button>
          </div>
        );
      case "confirmed":
      case "declined":
      case "cancelled":
        return (
          <div className="qr">
            <button onClick={restart}>
              <span className="ar">ابدأ من جديد</span> / Start again
            </button>
            <button onClick={() => router.push("/")}>{t("backToApp")}</button>
          </div>
        );
      default:
        return null;
    }
  })();

  return (
    <main className="chat">
      <header className="chead">
        <Link href="/" className="hb" aria-label={t("backToApp")}>
          <IconBack color="#fff" />
        </Link>
        <div className="av">
          <Use id="palm" width={22} height={28} style={{ color: "#fff" }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <b>{t("assistantName")}</b>
          <small>{typing ? "typing… · يكتب…" : t("assistantSub")}</small>
        </div>
        <button className="hb" onClick={() => setMenu((v) => !v)} aria-label={t("menu")} aria-expanded={menu}>
          <IconDots />
        </button>
      </header>
      {menu && (
        <div className="cmenu" role="menu">
          <button role="menuitem" onClick={restart}>
            {t("restartDemo")}
          </button>
          <Link role="menuitem" href="/" onClick={() => setMenu(false)}>
            {t("backToApp")}
          </Link>
        </div>
      )}

      <div className="cbody" ref={body} onClick={() => menu && setMenu(false)}>
        <span className="daypill">{t("today")}</span>
        {messages.map(renderMsg)}
        {typing && (
          <div className="typing" aria-label="typing">
            <i />
            <i />
            <i />
          </div>
        )}
        {quick}
      </div>

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          sendText();
        }}
      >
        <button type="button" className="plus" onClick={addPhoto} aria-label={t("attach")}>
          <IconPlus />
        </button>
        {recording !== null ? (
          <div className="rec" aria-live="polite">
            {fmtSecs(recSecs)} · {t("recording")}
          </div>
        ) : (
          <input className="in" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("message")} aria-label={t("message")} enterKeyHint="send" />
        )}
        {text.trim() && recording === null ? (
          <button type="submit" className="mic" aria-label={t("send")}>
            <IconSend />
          </button>
        ) : (
          <button type="button" className={`mic${recording !== null ? " recording" : ""}`} onClick={toggleMic} aria-label={t("mic")} aria-pressed={recording !== null}>
            {recording !== null ? <IconSend /> : <IconMic />}
          </button>
        )}
      </form>
    </main>
  );
}
