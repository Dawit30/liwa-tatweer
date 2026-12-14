"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { bundle, getProduct, maxQty, unitPrice, type L, type Lang } from "./data";
import { dict, westDigits, type DictKey } from "./i18n";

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
  t: (key: DictKey) => string;
  /** Picks the current-language string from bilingual data. */
  tr: (value: L) => string;
  setLang: (lang: Lang) => void;
  setLine: (productId: string, qty: number) => void;
  removeLine: (productId: string) => void;
  setBundleQty: (qty: number) => void;
  clearCart: () => void;
  toggleFollow: (farmId: string) => void;
  placeOrder: (input: { name: string; phone: string; slotId: string; payment: PaymentMethod }) => Order;
  advanceOrder: (id: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load once on the client.
  useEffect(() => {
    setState(load());
    setHydrated(true);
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

  const setLang = useCallback((lang: Lang) => setState((s) => ({ ...s, lang })), []);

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

  const toggleFollow = useCallback(
    (farmId: string) =>
      setState((s) => ({
        ...s,
        follows: s.follows.includes(farmId) ? s.follows.filter((f) => f !== farmId) : [...s.follows, farmId],
      })),
    [],
  );

  const placeOrder: Store["placeOrder"] = useCallback(
    ({ name, phone, slotId, payment }) => {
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

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      hydrated,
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
    [state, hydrated, t, tr, setLang, setLine, removeLine, setBundleQty, clearCart, toggleFollow, placeOrder, advanceOrder, toast, showToast],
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
