"use client";

import { useCallback, useEffect, useState } from "react";
import type { TalentBooking } from "./talent";

const KEY = "liwa:talent:v1";

function load(): TalentBooking[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? (list as TalentBooking[]) : [];
  } catch {
    return [];
  }
}

/** The visitor's talent bookings, kept in this browser (separate from farm orders). */
export function useTalentBookings() {
  const [bookings, setBookings] = useState<TalentBooking[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setBookings(load());
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === KEY && setBookings(load());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const save = useCallback((next: (list: TalentBooking[]) => TalentBooking[]) => {
    const list = next(load());
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* storage full or blocked: keep it for this visit */
    }
    setBookings(list);
  }, []);

  const add = useCallback((b: TalentBooking) => save((list) => [b, ...list]), [save]);
  const update = useCallback(
    (id: string, patch: Partial<TalentBooking>) => save((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b))),
    [save],
  );

  return { bookings, ready, add, update };
}
