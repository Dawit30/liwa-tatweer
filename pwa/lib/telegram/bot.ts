/**
 * Hayyak farmer bot. Flow: choose language → short intro → (farm name, first time only)
 * → product photo → AI listing draft → Yes / No / Edit. Nothing is published without Yes.
 * State lives in public.telegram_sessions; every write uses the service role.
 */
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Json, Tables } from "@/lib/supabase/types";
import { analyzeProduct, parseVoice, scrub, scrubName, UNITS } from "./ai";
import { transcribe } from "./stt";
import { clearButtons, download, editOrSend, esc, send, tg, typing, type Keyboard } from "./api";
import { copy, LANG_PROMPT, UNIT_LABEL, type BotLang } from "./copy";
import { answerOrder, bringList } from "./orders";

/* ---------- Telegram update shapes (only the fields we use) ---------- */

type User = { id: number; first_name: string; last_name?: string; username?: string };
type Message = {
  message_id: number;
  chat: { id: number; type: string };
  from?: User;
  text?: string;
  caption?: string;
  photo?: { file_id: string }[];
  document?: { file_id: string; mime_type?: string };
  voice?: { file_id: string; duration: number; mime_type?: string };
  audio?: { file_id: string; duration: number; mime_type?: string };
};
export type Update = {
  update_id: number;
  message?: Message;
  callback_query?: { id: string; from: User; data?: string; message?: { message_id: number; chat: { id: number } } };
};

type Draft = {
  kind?: undefined;
  /** null for a listing started by voice: a photo can be added before publishing. */
  file_id: string | null;
  name: string;
  name_ar: string;
  description: string;
  description_ar: string;
  category: string | null;
  unit: string;
  price: number | null;
  price_suggested: boolean;
  stock: number | null;
};
/** A stock change heard in a voice note, waiting for the farmer's Yes. */
type StockChange = {
  kind: "stock";
  product_id: string;
  name: string;
  unit: string;
  current: number;
  action: "add" | "set" | "sold_out" | "available";
  quantity: number | null;
};
type Session = Omit<Tables<"telegram_sessions">, "draft"> & { draft: Draft | StockChange | null };
type Step =
  | "language"
  | "farm_name"
  | "photo"
  | "analyzing"
  | "review"
  | "publishing"
  | "stock"
  | "stock_qty"
  | `edit:${"name" | "price" | "stock" | "desc"}`;

const db = supabaseAdmin;
const ARABIC = /[؀-ۿ]/;

/* ---------- session ---------- */

async function loadSession(chatId: number): Promise<Session> {
  const { data, error } = await db().from("telegram_sessions").select("*").eq("chat_id", chatId).maybeSingle();
  if (error) throw error;
  if (data) return data as unknown as Session;
  const { data: farmer } = await db().from("farmers").select("id").eq("telegram_chat_id", chatId).maybeSingle();
  const row = { chat_id: chatId, farmer_id: farmer?.id ?? null, step: "language" };
  const { data: created, error: e2 } = await db().from("telegram_sessions").upsert(row).select("*").single();
  if (e2) throw e2;
  return created as unknown as Session;
}

async function save(chatId: number, patch: { step?: Step; draft?: Draft | StockChange | null; language?: BotLang; farmer_id?: string }) {
  const { error } = await db()
    .from("telegram_sessions")
    .update({ ...patch, draft: patch.draft === undefined ? undefined : (patch.draft as unknown as Json) })
    .eq("chat_id", chatId);
  if (error) throw error;
}

/** Moves to `to` only if the session is still in one of `from` (guards double taps and parallel updates). */
async function claim(chatId: number, from: Step[], to: Step) {
  const { data } = await db().from("telegram_sessions").update({ step: to }).eq("chat_id", chatId).in("step", from).select("chat_id");
  return Boolean(data?.length);
}

const farmOf = async (farmerId: string | null) =>
  farmerId
    ? (await db().from("farms").select("id, name").eq("farmer_id", farmerId).order("created_at").limit(1).maybeSingle()).data
    : null;

const categories = async () => (await db().from("categories").select("id, slug, name, name_ar").order("name")).data ?? [];

/* ---------- views ---------- */

const langKeyboard: Keyboard = [[{ text: "English", callback_data: "lang:en" }, { text: "العربية", callback_data: "lang:ar" }]];

function decisionKeyboard(l: BotLang): Keyboard {
  const t = copy[l];
  return [[{ text: t.yes, callback_data: "d:yes" }, { text: t.no, callback_data: "d:no" }, { text: t.edit, callback_data: "d:edit" }]];
}

function editKeyboard(l: BotLang): Keyboard {
  const t = copy[l];
  const b = (text: string, f: string) => ({ text, callback_data: `e:${f}` });
  return [
    [b(t.name, "name"), b(t.price, "price")],
    [b(t.stock, "stock"), b(t.unit, "unit")],
    [b(t.category, "cat"), b(t.description, "desc")],
    [b(t.back, "back")],
  ];
}

async function draftText(d: Draft, l: BotLang, ask = true) {
  const t = copy[l];
  const unit = UNIT_LABEL[d.unit]?.[l] ?? d.unit;
  const cat = d.category ? (await categories()).find((c) => c.slug === d.category) : null;
  const miss = `<i>${t.missing}</i>`;
  const lines = [
    t.draftTitle,
    "",
    `<b>${t.name}:</b> ${esc(l === "ar" ? `${d.name_ar} · ${d.name}` : `${d.name} · ${d.name_ar}`)}`,
    `<b>${t.price}:</b> ${d.price == null ? miss : `${d.price} AED / ${esc(unit)}${d.price_suggested ? ` <i>(${t.suggested})</i>` : ""}`}`,
    `<b>${t.stock}:</b> ${d.stock == null ? miss : `${d.stock} ${esc(unit)}`}`,
    `<b>${t.category}:</b> ${cat ? esc(l === "ar" ? (cat.name_ar ?? cat.name) : cat.name) : miss}`,
    `<b>${t.description}:</b> ${esc(l === "ar" ? d.description_ar : d.description)}`,
  ];
  if (ask) lines.push("", t.confirm);
  return lines.join("\n");
}

const showDraft = async (chatId: number, d: Draft, l: BotLang, messageId?: number) =>
  editOrSend(chatId, messageId, await draftText(d, l), decisionKeyboard(l));

/* ---------- entry ---------- */

export async function handleUpdate(u: Update) {
  if (u.callback_query) return onCallback(u.callback_query);
  const m = u.message;
  if (!m || m.chat.type !== "private") return;
  const chatId = m.chat.id;
  const s = await loadSession(chatId);
  const l = (s.language as BotLang | null) ?? "en";
  const t = copy[l];
  const text = m.text?.trim();

  if (text?.startsWith("/start")) return start(chatId, m.from, s, text.split(/\s+/)[1]);
  if (text === "/language") {
    await save(chatId, { step: "language" });
    return send(chatId, LANG_PROMPT, langKeyboard);
  }
  if (text === "/help") return send(chatId, t.help);
  if (text === "/orders") return send(chatId, await bringList(s.farmer_id, l));
  if (text === "/cancel") {
    await save(chatId, { step: s.farmer_id ? "photo" : s.language ? "farm_name" : "language", draft: null });
    return send(chatId, `${t.cancelled} ${t.another}`);
  }

  if (s.step === "language" || !s.language) return send(chatId, LANG_PROMPT, langKeyboard);

  const photo = m.photo?.at(-1)?.file_id ?? (m.document?.mime_type?.startsWith("image/") ? m.document.file_id : undefined);
  if (photo) return onPhoto(chatId, s, l, photo, m.caption);
  const voice = m.voice ?? m.audio;
  if (voice) return onVoice(chatId, s, l, voice);

  if (!text) return send(chatId, s.step === "farm_name" ? t.askFarm : t.sendPhoto);
  if (s.step === "farm_name") return onFarmName(chatId, m.from, s, l, text);
  if (s.step.startsWith("edit:") && s.draft?.kind === undefined && s.draft) return onEditText(chatId, s, l, text);
  if (s.step === "stock_qty" && s.draft?.kind === "stock") return onStockQty(chatId, s.draft, l, text);
  if (s.step === "stock" && s.draft?.kind === "stock") return showStock(chatId, s.draft, l);
  if (s.step === "analyzing" || s.step === "publishing") return send(chatId, t.busy);
  if (s.step === "review" && s.draft && s.draft.kind === undefined) return showDraft(chatId, s.draft, l);
  return send(chatId, t.askPhoto);
}

async function start(chatId: number, from: User | undefined, s: Session, token?: string) {
  // Deep link t.me/<bot>?start=<link_token> connects an existing farmer record to this chat.
  if (token && /^[\w-]{6,64}$/.test(token)) {
    const { data: f } = await db().from("farmers").select("id, telegram_chat_id").eq("link_token", token).maybeSingle();
    if (f && (f.telegram_chat_id == null || f.telegram_chat_id === chatId)) {
      await db().from("farmers").update({ telegram_chat_id: chatId, telegram_username: from?.username ?? null, link_token: null }).eq("id", f.id);
      await save(chatId, { farmer_id: f.id });
      s.farmer_id = f.id;
    }
  }
  await save(chatId, { step: "language", draft: null });
  return send(chatId, LANG_PROMPT, langKeyboard);
}

async function onLanguage(chatId: number, s: Session, l: BotLang, messageId?: number) {
  const t = copy[l];
  if (messageId) await clearButtons(chatId, messageId);
  const farm = await farmOf(s.farmer_id);
  await save(chatId, { language: l, step: farm ? "photo" : "farm_name", draft: null });
  if (s.farmer_id) await db().from("farmers").update({ language: l }).eq("id", s.farmer_id);
  await send(chatId, t.intro);
  return send(chatId, farm ? t.askPhoto : t.askFarm);
}

async function onFarmName(chatId: number, from: User | undefined, s: Session, l: BotLang, text: string) {
  const t = copy[l];
  const name = text.slice(0, 80);
  let farmerId = s.farmer_id;
  if (!farmerId) {
    const fullName = [from?.first_name, from?.last_name].filter(Boolean).join(" ") || name;
    const { data, error } = await db()
      .from("farmers")
      .insert({ full_name: fullName, telegram_chat_id: chatId, telegram_username: from?.username ?? null, language: l })
      .select("id")
      .single();
    if (error) throw error;
    farmerId = data.id;
  }
  const { error } = await db().from("farms").insert({ farmer_id: farmerId, name });
  if (error) throw error;
  await save(chatId, { farmer_id: farmerId, step: "photo" });
  await send(chatId, t.farmSaved(esc(name)));
  return send(chatId, t.askPhoto);
}

async function onPhoto(chatId: number, s: Session, l: BotLang, fileId: string, caption?: string) {
  const t = copy[l];
  if (s.step === "farm_name") return send(chatId, t.askFarm);
  // A listing started by voice: this photo completes it, no new analysis needed.
  if (s.step === "review" && s.draft && s.draft.kind === undefined && !s.draft.file_id) {
    const d = { ...s.draft, file_id: fileId };
    await save(chatId, { draft: d });
    await send(chatId, t.photoAdded);
    return showDraft(chatId, d, l);
  }
  const stale = Date.now() - Date.parse(s.updated_at) > 120_000; // a crashed analysis must not block forever
  const from: Step[] = stale ? ["photo", "review", "analyzing", "publishing", "stock", "stock_qty"] : ["photo", "review", "stock", "stock_qty"];
  if (s.step.startsWith("edit:")) from.push(s.step as Step);
  if (!(await claim(chatId, from, "analyzing"))) return send(chatId, t.busy);

  const status = await send(chatId, t.analyzing);
  await typing(chatId);
  try {
    const cats = await categories();
    const a = await analyzeProduct(await download(fileId), caption, cats.map((c) => c.slug));
    if (!a?.is_product) {
      await save(chatId, { step: "photo", draft: null });
      return editOrSend(chatId, status.message_id, a ? t.notProduct : t.aiError);
    }
    const draft: Draft = {
      file_id: fileId,
      name: scrubName(a.name).slice(0, 80),
      name_ar: scrubName(a.name_ar).slice(0, 80),
      description: scrub(a.description).slice(0, 500),
      description_ar: scrub(a.description_ar).slice(0, 500),
      category: cats.some((c) => c.slug === a.category) ? a.category : null,
      unit: a.unit,
      price: a.price != null && a.price > 0 ? Math.round(a.price * 100) / 100 : null,
      price_suggested: a.price_suggested,
      stock: a.stock != null && a.stock > 0 ? a.stock : null,
    };
    await save(chatId, { step: "review", draft });
    return showDraft(chatId, draft, l, status.message_id);
  } catch (err) {
    console.error("telegram analyze", err);
    await save(chatId, { step: "photo" });
    return editOrSend(chatId, status.message_id, t.aiError);
  }
}

async function onEditText(chatId: number, s: Session, l: BotLang, text: string) {
  const t = copy[l];
  const d = { ...(s.draft as Draft) };
  const field = s.step.slice(5);
  if (field === "price" || field === "stock") {
    const n = Number(text.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[^\d.]/g, ""));
    if (!Number.isFinite(n) || n <= 0 || n > 1_000_000) return send(chatId, t.badNumber);
    if (field === "price") Object.assign(d, { price: Math.round(n * 100) / 100, price_suggested: false });
    else d.stock = n;
  } else if (field === "name") {
    const v = scrubName(text).slice(0, 80);
    if (!v) return send(chatId, t.askName);
    if (ARABIC.test(v)) d.name_ar = v;
    else d.name = v;
  } else if (field === "desc") {
    d.description = d.description_ar = scrub(text).slice(0, 500);
  }
  await save(chatId, { step: "review", draft: d });
  return showDraft(chatId, d, l);
}

/* ---------- buttons ---------- */

async function onCallback(q: NonNullable<Update["callback_query"]>) {
  await tg("answerCallbackQuery", { callback_query_id: q.id }).catch(() => {});
  const chatId = q.message?.chat.id;
  const msgId = q.message?.message_id;
  if (!chatId || !q.data) return;
  const s = await loadSession(chatId);
  const [kind, value] = q.data.split(":");

  if (kind === "lang" && (value === "en" || value === "ar")) return onLanguage(chatId, s, value, msgId);

  const l = (s.language as BotLang | null) ?? "en";
  const t = copy[l];

  // Order alert buttons work whatever the listing conversation is doing.
  if (kind === "o") {
    const [, answer, orderId] = q.data.split(":");
    const reply = await answerOrder(s.farmer_id, orderId ?? "", answer === "ok", l);
    if (msgId) await clearButtons(chatId, msgId);
    return send(chatId, reply);
  }

  if (kind === "s") return onStockAnswer(chatId, s, l, value === "yes", msgId);

  const d = s.draft?.kind === undefined ? s.draft : null;
  if (!d || !(s.step === "review" || s.step.startsWith("edit:"))) {
    if (msgId) await clearButtons(chatId, msgId); // button from an old draft
    return;
  }

  if (kind === "d" && value === "yes") return publish(chatId, s, d, l, msgId);
  if (kind === "d" && value === "no") {
    await save(chatId, { step: "photo", draft: null });
    await editOrSend(chatId, msgId, t.discarded);
    return send(chatId, t.another);
  }
  if (kind === "d" && value === "edit") return editOrSend(chatId, msgId, `${await draftText(d, l, false)}\n\n${t.whatEdit}`, editKeyboard(l));

  if (kind === "e") {
    if (value === "back") {
      await save(chatId, { step: "review" });
      return showDraft(chatId, d, l, msgId);
    }
    if (value === "unit") {
      const row = UNITS.map((u) => ({ text: UNIT_LABEL[u][l], callback_data: `u:${u}` }));
      return editOrSend(chatId, msgId, t.pickUnit, [row.slice(0, 4), row.slice(4), [{ text: t.back, callback_data: "e:back" }]]);
    }
    if (value === "cat") {
      const cats = await categories();
      const row = cats.map((c) => ({ text: l === "ar" ? (c.name_ar ?? c.name) : c.name, callback_data: `c:${c.slug}` }));
      return editOrSend(chatId, msgId, t.pickCategory, [row, [{ text: t.back, callback_data: "e:back" }]]);
    }
    const ask = { name: t.askName, price: t.askPrice, stock: t.askStock, desc: t.askDescription }[value as "name"];
    if (!ask) return;
    if (msgId) await clearButtons(chatId, msgId);
    await save(chatId, { step: `edit:${value}` as Step });
    return send(chatId, ask);
  }

  if (kind === "u" && (UNITS as readonly string[]).includes(value)) {
    const next = { ...d, unit: value };
    await save(chatId, { step: "review", draft: next });
    return showDraft(chatId, next, l, msgId);
  }
  if (kind === "c") {
    const next = { ...d, category: (await categories()).some((c) => c.slug === value) ? value : d.category };
    await save(chatId, { step: "review", draft: next });
    return showDraft(chatId, next, l, msgId);
  }
}

async function publish(chatId: number, s: Session, d: Draft, l: BotLang, msgId?: number) {
  const t = copy[l];
  // Price and quantity must come from the farmer before anything goes live.
  if (d.price == null || d.stock == null) {
    const field = d.price == null ? "price" : "stock";
    await save(chatId, { step: `edit:${field}` });
    if (msgId) await clearButtons(chatId, msgId);
    return send(chatId, `${t.needFirst(field === "price" ? t.price : t.stock)}\n${field === "price" ? t.askPrice : t.askStock}`);
  }
  if (!(await claim(chatId, [s.step as Step], "publishing"))) return;
  await editOrSend(chatId, msgId, t.publishing);

  try {
    const farm = await farmOf(s.farmer_id);
    if (!farm || !s.farmer_id) throw new Error("No farm for this chat");
    let imageUrl: string | null = null;
    if (d.file_id) {
      const img = await download(d.file_id);
      const path = `${farm.id}/${randomUUID()}.${img.mime.split("/")[1]}`;
      const up = await db().storage.from("product-images").upload(path, img.bytes, { contentType: img.mime });
      if (up.error) throw up.error;
      imageUrl = db().storage.from("product-images").getPublicUrl(path).data.publicUrl;
    }
    const categoryId = d.category ? (await categories()).find((c) => c.slug === d.category)?.id ?? null : null;

    const { error } = await db().from("products").insert({
      slug: `p-${randomUUID().slice(0, 8)}`, // the app's product id, used in URLs and at checkout
      farm_id: farm.id,
      category_id: categoryId,
      name: d.name,
      name_ar: d.name_ar,
      description: d.description,
      price: d.price,
      unit: d.unit,
      stock_quantity: d.stock,
      image_url: imageUrl,
      is_available: true,
      is_organic: false, // PRD: never claim organic
    });
    if (error) throw error;
    revalidatePath("/", "layout"); // show the listing to visitors now, not after the next refresh
    await db().from("notifications").insert({ recipient_type: "farmer", recipient_id: s.farmer_id, title: t.notifTitle(l === "ar" ? d.name_ar : d.name) });
    await save(chatId, { step: "photo", draft: null });
    await editOrSend(chatId, msgId, `${await draftText(d, l, false)}\n\n${t.published(esc(l === "ar" ? d.name_ar : d.name))}`);
    return send(chatId, t.another);
  } catch (err) {
    console.error("telegram publish", err);
    await save(chatId, { step: "review" });
    return editOrSend(chatId, msgId, `${await draftText(d, l)}\n\n⚠️ ${t.publishError}`, decisionKeyboard(l));
  }
}

/* ---------- voice notes ---------- */

const stockKeyboard = (l: BotLang): Keyboard => [[
  { text: copy[l].yes, callback_data: "s:yes" },
  { text: copy[l].no, callback_data: "s:no" },
]];

function stockLine(c: StockChange, l: BotLang) {
  const t = copy[l];
  const u = esc(UNIT_LABEL[c.unit]?.[l] ?? c.unit);
  const n = esc(c.name);
  if (c.action === "add") return t.stockAdd(c.quantity!, u, n, c.current + c.quantity!);
  if (c.action === "set") return t.stockSet(c.quantity!, u, n);
  return c.action === "sold_out" ? t.stockSoldOut(n) : t.stockAvailable(n);
}

const showStock = (chatId: number, c: StockChange, l: BotLang, messageId?: number) =>
  editOrSend(chatId, messageId, copy[l].stockConfirm(stockLine(c, l)), stockKeyboard(l));

/** Voice note → ElevenLabs transcript → Gemini decides: new listing draft or stock change. Both are read back before anything changes. */
async function onVoice(chatId: number, s: Session, l: BotLang, voice: { file_id: string; duration: number }) {
  const t = copy[l];
  if (s.step === "farm_name") return send(chatId, t.askFarm);
  if (voice.duration > 120) return send(chatId, t.voiceTooLong);
  const stale = Date.now() - Date.parse(s.updated_at) > 120_000;
  const from: Step[] = stale ? ["photo", "review", "stock", "stock_qty", "analyzing", "publishing"] : ["photo", "review", "stock", "stock_qty"];
  if (!(await claim(chatId, from, "analyzing"))) return send(chatId, t.busy);

  const status = await send(chatId, t.listening);
  await typing(chatId);
  let transcript: string;
  try {
    transcript = await transcribe(await download(voice.file_id), l);
  } catch (err) {
    console.error("telegram stt", err);
    await save(chatId, { step: "photo", draft: null });
    return editOrSend(chatId, status.message_id, t.sttError);
  }
  if (!transcript) {
    await save(chatId, { step: "photo", draft: null });
    return editOrSend(chatId, status.message_id, t.sttError);
  }
  await editOrSend(chatId, status.message_id, t.heard(esc(transcript.slice(0, 600))));

  try {
    const farm = await farmOf(s.farmer_id);
    const products = farm
      ? ((await db().from("products").select("id, name, name_ar, unit, stock_quantity").eq("farm_id", farm.id)).data ?? [])
      : [];
    const cats = await categories();
    const v = await parseVoice(transcript, products.flatMap((p) => [p.name, p.name_ar ?? ""]).filter(Boolean), cats.map((c) => c.slug), l);

    if (v?.intent === "new_listing" && v.listing) {
      const a = v.listing;
      const draft: Draft = {
        file_id: null,
        name: scrubName(a.name).slice(0, 80),
        name_ar: scrubName(a.name_ar).slice(0, 80),
        description: scrub(a.description).slice(0, 500),
        description_ar: scrub(a.description_ar).slice(0, 500),
        category: cats.some((c) => c.slug === a.category) ? a.category : null,
        unit: a.unit,
        price: a.price != null && a.price > 0 ? Math.round(a.price * 100) / 100 : null,
        price_suggested: false,
        stock: a.stock != null && a.stock > 0 ? a.stock : null,
      };
      await save(chatId, { step: "review", draft });
      await showDraft(chatId, draft, l);
      return send(chatId, v.question ? esc(v.question) : t.addPhoto);
    }

    if (v?.intent === "stock_update" && v.stock) {
      const p = products.find((x) => x.name === v.stock!.product || x.name_ar === v.stock!.product);
      if (!p) {
        await save(chatId, { step: "photo", draft: null });
        return send(chatId, t.noMatch);
      }
      const q = v.stock.quantity != null && v.stock.quantity > 0 ? v.stock.quantity : null;
      const change: StockChange = {
        kind: "stock",
        product_id: p.id,
        name: l === "ar" ? (p.name_ar ?? p.name) : p.name,
        unit: p.unit,
        current: Number(p.stock_quantity),
        action: v.stock.action,
        quantity: q,
      };
      // Never guess a number: ask for it before the read-back.
      if ((change.action === "add" || change.action === "set") && q == null) {
        await save(chatId, { step: "stock_qty", draft: change });
        return send(chatId, t.stockAsk);
      }
      await save(chatId, { step: "stock", draft: change });
      return showStock(chatId, change, l);
    }

    await save(chatId, { step: "photo", draft: null });
    return send(chatId, v?.question ? esc(v.question) : t.voiceUnclear);
  } catch (err) {
    console.error("telegram voice", err);
    await save(chatId, { step: "photo", draft: null });
    return send(chatId, t.aiError);
  }
}

async function onStockQty(chatId: number, c: StockChange, l: BotLang, text: string) {
  const t = copy[l];
  const n = Number(text.replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660)).replace(/[^\d.]/g, ""));
  if (!Number.isFinite(n) || n <= 0 || n > 1_000_000) return send(chatId, t.badNumber);
  const next = { ...c, quantity: n };
  await save(chatId, { step: "stock", draft: next });
  return showStock(chatId, next, l);
}

async function onStockAnswer(chatId: number, s: Session, l: BotLang, yes: boolean, msgId?: number) {
  const t = copy[l];
  const c = s.draft?.kind === "stock" ? s.draft : null;
  if (!c || !(await claim(chatId, ["stock"], "publishing"))) {
    if (msgId) await clearButtons(chatId, msgId); // old or already answered
    return;
  }
  if (!yes) {
    await save(chatId, { step: "photo", draft: null });
    return editOrSend(chatId, msgId, t.stockCancelled);
  }
  try {
    // Re-read the stock so a concurrent order isn't overwritten by the number shown earlier.
    const { data: p, error } = await db().from("products").select("stock_quantity").eq("id", c.product_id).single();
    if (error) throw error;
    const now = Number(p.stock_quantity);
    const patch =
      c.action === "add"
        ? { stock_quantity: now + c.quantity!, is_available: true }
        : c.action === "set"
          ? { stock_quantity: c.quantity!, is_available: c.quantity! > 0 }
          : c.action === "sold_out"
            ? { stock_quantity: 0, is_available: false }
            : { is_available: true };
    const { error: e2 } = await db().from("products").update(patch).eq("id", c.product_id);
    if (e2) throw e2;
    revalidatePath("/", "layout");
    await save(chatId, { step: "photo", draft: null });
    return editOrSend(chatId, msgId, `${stockLine(c, l)}\n\n${t.stockDone}`);
  } catch (err) {
    console.error("telegram stock", err);
    await save(chatId, { step: "stock" });
    return editOrSend(chatId, msgId, `${t.stockConfirm(stockLine(c, l))}\n\n⚠️ ${t.publishError}`, stockKeyboard(l));
  }
}
