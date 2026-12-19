"use client";

import { useCallback, useEffect, useState } from "react";
import type { BookingStatus, TalentBooking } from "./talent";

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

  // Pull the provider's answers for bookings saved on the server. Offline or not set up: keep the local copy.
  useEffect(() => {
    let alive = true;
    const sync = async () => {
      const ids = load().map((b) => b.id);
      if (!ids.length) return;
      try {
        const res = await fetch(`/api/talent/status?ids=${ids.join(",")}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { live: boolean; bookings: { id: string; status: BookingStatus }[] };
        if (!alive) return;
        const remote = new Map(data.bookings.map((b) => [b.id, b.status]));
        if (data.bookings.some((b) => load().find((l) => l.id === b.id)?.status !== b.status))
          save((list) => list.map((b) => (remote.has(b.id) ? { ...b, status: remote.get(b.id)!, synced: true } : b)));
        else if (data.bookings.length) save((list) => list.map((b) => (remote.has(b.id) && !b.synced ? { ...b, synced: true } : b)));
      } catch {
        /* offline */
      }
    };
    sync();
    const t = setInterval(sync, 15000);
    window.addEventListener("focus", sync);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener("focus", sync);
    };
  }, [save]);

  return { bookings, ready, add, update };
}
