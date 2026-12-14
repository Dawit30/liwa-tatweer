"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { bundle, getProduct, maxQty, unitPrice, type L, type Lang } from "./data";
import * as db from "./db";
import { dict, westDigits, type DictKey } from "./i18n";
import { supabase } from "./supabase/client";

/* ---------- types ---------- */

export interface CartLine {
  productId: string;
  qty: number;
}

export interface Cart {
  lines: CartLine[];
  /** Number of Camp Boxes (0 = none). */
  bundleQty: number;
}

export type PaymentMethod = "online" | "hub";

export interface OrderLine {
  productId: string;
  farmId: string;
  name: L;
  unit: L;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface Order {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  slotId: string;
  payment: PaymentMethod;
  lines: OrderLine[];
  bundleQty: number;
  bundlePrice: number;
  total: number;
  /** 0 Placed · 1 Confirmed by farmer · 2 Ready for pickup · 3 Collected */
  status: number;
}

interface Persisted {
  lang: Lang;
  cart: Cart;
  follows: string[];
  orders: Order[];
  /** Last details typed at checkout, to prefill next time. */
  contact: { name: string; phone: string };
}

const EMPTY: Persisted = {
  lang: "en",
  cart: { lines: [], bundleQty: 0 },
  follows: [],
  orders: [],
  contact: { name: "", phone: "" },
};

const STORAGE_KEY = "liwa:v1";
export const LANG_KEY = "liwa:lang";
export const STATUS_COUNT = 4;

/* ---------- pure helpers ---------- */

export function cartLineTotal(line: CartLine) {
  const p = getProduct(line.productId);
  return p ? unitPrice(p, line.qty) * line.qty : 0;
}

export function cartTotal(cart: Cart) {
  return cart.lines.reduce((t, l) => t + cartLineTotal(l), 0) + cart.bundleQty * bundle.price;
}

export function cartCount(cart: Cart) {
  // Count distinct items: one per product line plus one per box.
  return cart.lines.length + cart.bundleQty;
}

function makeOrderId() {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const rand = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return `LW-${yy}${mm}-${rand}`;
}

/** Start of a pickup slot ("today-16", "tomorrow-10") in Gulf time (UTC+4, no DST). */
function slotStart(slotId: string): Date | undefined {
  const m = /^(today|tomorrow)-(\d{1,2})$/.exec(slotId);
  if (!m) return undefined;
  const gulf = new Date(Date.now() + 4 * 3600_000);
  gulf.setUTCDate(gulf.getUTCDate() + (m[1] === "tomorrow" ? 1 : 0));
  return new Date(Date.UTC(gulf.getUTCFullYear(), gulf.getUTCMonth(), gulf.getUTCDate(), Number(m[2]) - 4));
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const data = JSON.parse(raw) as Partial<Persisted>;
    return {
      lang: data.lang === "ar" ? "ar" : "en",
      cart: {
        // Drop lines whose product no longer exists in the sample data.
        lines: (data.cart?.lines ?? []).filter((l) => getProduct(l.productId) && l.qty > 0),
        bundleQty: Math.max(0, data.cart?.bundleQty ?? 0),
      },
      follows: Array.isArray(data.follows) ? data.follows : [],
      orders: Array.isArray(data.orders) ? data.orders : [],
      contact: data.contact ?? EMPTY.contact,
    };
  } catch {
    return EMPTY;
  }
}

/* ---------- context ---------- */

interface Store extends Persisted {
  hydrated: boolean;
  /** Signed-in visitor, or null. Permissions come from this session + RLS, never from local state. */
  userId: string | null;
  signOut: () => Promise<void>;
  t: (key: DictKey) => string;
  /** Picks the current-language string from bilingual data. */
  tr: (value: L) => string;
  setLang: (lang: Lang) => void;
  setLine: (productId: string, qty: number) => void;
  removeLine: (productId: string) => void;
  setBundleQty: (qty: number) => void;
  clearCart: () => void;
  toggleFollow: (farmId: string) => void;
  /** Saves the order to Supabase, then locally. Throws (and keeps the cart) if the server refuses. */
  placeOrder: (input: { name: string; phone: string; slotId: string; payment: PaymentMethod }) => Promise<Order>;
  advanceOrder: (id: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load once on the client.
  useEffect(() => {
    setState(load());
    setHydrated(true);
  }, []);

  // Follow the auth session; the server copy of followed farms wins over this device's.
  useEffect(() => {
    let current: string | null = null;
    const { data } = supabase().auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id ?? null;
      if (id === current) return;
      current = id;
      setUserId(id);
      // Deferred: Supabase must not be awaited inside this callback.
      if (id) setTimeout(() => db.getFollowedSlugs().then((follows) => setState((s) => ({ ...s, follows }))).catch(() => undefined));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Persist every change after loading.
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      localStorage.setItem(LANG_KEY, state.lang);
    } catch {
      /* storage full or blocked: the app keeps working in memory */
    }
  }, [state, hydrated]);

  // Keep <html lang dir> in step with the language.
  useEffect(() => {
    const el = document.documentElement;
    el.lang = state.lang;
    el.dir = state.lang === "ar" ? "rtl" : "ltr";
  }, [state.lang]);

  const t = useCallback((key: DictKey) => dict[key][state.lang], [state.lang]);
  const tr = useCallback((value: L) => value[state.lang], [state.lang]);

  const setLang = useCallback(
    (lang: Lang) => {
      setState((s) => ({ ...s, lang }));
      if (userId) db.updateProfile(userId, { preferred_language: lang }).catch(() => undefined);
    },
    [userId],
  );

  const setLine = useCallback((productId: string, qty: number) => {
    const p = getProduct(productId);
    if (!p) return;
    const q = Math.min(maxQty(p), Math.max(0, Math.round(qty)));
    setState((s) => {
      const others = s.cart.lines.filter((l) => l.productId !== productId);
      const exists = s.cart.lines.some((l) => l.productId === productId);
      const lines =
        q === 0
          ? others
          : exists
            ? s.cart.lines.map((l) => (l.productId === productId ? { ...l, qty: q } : l))
            : [...s.cart.lines, { productId, qty: q }];
      return { ...s, cart: { ...s.cart, lines } };
    });
  }, []);

  const removeLine = useCallback((productId: string) => setLine(productId, 0), [setLine]);

  const setBundleQty = useCallback(
    (qty: number) => setState((s) => ({ ...s, cart: { ...s.cart, bundleQty: Math.min(3, Math.max(0, qty)) } })),
    [],
  );

  const clearCart = useCallback(() => setState((s) => ({ ...s, cart: EMPTY.cart })), []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  // Optimistic: flip locally, save to Supabase, flip back if that fails.
  const toggleFollow = useCallback(
    (farmId: string) => {
      const follow = !state.follows.includes(farmId);
      const apply = (on: boolean) =>
        setState((s) => ({ ...s, follows: on ? [...new Set([...s.follows, farmId])] : s.follows.filter((f) => f !== farmId) }));
      apply(follow);
      if (!userId) return;
      db.setFollowed(userId, farmId, follow).catch(() => {
        apply(!follow);
        showToast(dict.syncErr[state.lang]);
      });
    },
    [state.follows, state.lang, userId, showToast],
  );

  const placeOrder: Store["placeOrder"] = useCallback(
    async ({ name, phone, slotId, payment }) => {
      const lines: OrderLine[] = state.cart.lines.flatMap((l) => {
        const p = getProduct(l.productId);
        if (!p) return [];
        const up = unitPrice(p, l.qty);
        return [{ productId: p.id, farmId: p.farmId, name: p.name, unit: p.unit, qty: l.qty, unitPrice: up, total: up * l.qty }];
      });
      let id = makeOrderId();
      while (state.orders.some((o) => o.id === id)) id = makeOrderId();
      const order: Order = {
        id,
        createdAt: new Date().toISOString(),
        name: name.trim(),
        phone: phone.trim(),
        slotId,
        payment,
        lines,
        bundleQty: state.cart.bundleQty,
        bundlePrice: bundle.price,
        total: cartTotal(state.cart),
        status: 0,
      };
      // The Camp Box spans several farms and has no product row yet, so it is noted on the order.
      if (lines.length)
        await db.placeOrder({
          items: lines.map((l) => ({ product: l.productId, quantity: l.qty })),
          payment: payment === "online" ? "online" : "cash",
          pickup: slotStart(slotId),
          notes: [id, order.bundleQty ? `+ ${order.bundleQty} × ${bundle.name.en}` : "", `${order.name} ${order.phone}`].filter(Boolean).join(" · "),
        });
      // Save the order and clear the cart in one update, so storage never holds both.
      setState((s) => ({
        ...s,
        orders: [order, ...s.orders],
        cart: EMPTY.cart,
        contact: { name: order.name, phone: order.phone },
      }));
      return order;
    },
    [state.cart, state.orders],
  );

  const advanceOrder = useCallback(
    (id: string) =>
      setState((s) => ({
        ...s,
        orders: s.orders.map((o) => (o.id === id ? { ...o, status: Math.min(STATUS_COUNT - 1, o.status + 1) } : o)),
      })),
    [],
  );

  // Clears this device's copy of the visitor's data, keeping only the language.
  const signOut = useCallback(async () => {
    await supabase().auth.signOut();
    setState((s) => ({ ...EMPTY, lang: s.lang }));
  }, []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      hydrated,
      userId,
      signOut,
      t,
      tr,
      setLang,
      setLine,
      removeLine,
      setBundleQty,
      clearCart,
      toggleFollow,
      placeOrder,
      advanceOrder,
      toast,
      showToast,
    }),
    [state, hydrated, userId, signOut, t, tr, setLang, setLine, removeLine, setBundleQty, clearCart, toggleFollow, placeOrder, advanceOrder, toast, showToast],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/** UAE mobile: optional +971 / 00971 / 0, then 5X and seven digits. */
export function isUaeMobile(input: string) {
  const s = westDigits(input).replace(/[\s\-()]/g, "");
  return /^(?:\+971|00971|971|0)?5[024568]\d{7}$/.test(s);
}
