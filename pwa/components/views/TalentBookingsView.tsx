"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { useTalentBookings } from "@/lib/useTalentBookings";
import { STATUS_CLASS, STATUS_LABEL, TALENT_T, fmtDay, fmtTime, getProvider } from "@/lib/talent";
import { EmptyState, TopBar } from "@/components/ui";
import { TalentAvatar } from "@/components/talent/TalentUi";

export function TalentBookingsView() {
  const { tr, lang } = useStore();
  const { bookings, ready } = useTalentBookings();

  return (
    <main className="page">
      <TopBar title={tr(TALENT_T.myBookings)} back="/talent" />
      {ready && !bookings.length ? (
        <EmptyState title={tr(TALENT_T.noBookings)} text={tr(TALENT_T.noBookingsP)}>
          <Link href="/talent" className="btn">
            {tr(TALENT_T.findLocal)}
          </Link>
        </EmptyState>
      ) : (
        <div className="tl-list">
          {bookings.map((b) => {
            const p = getProvider(b.providerId);
            if (!p) return null;
            return (
              <Link key={b.id} href={`/talent/bookings/${b.id}`} className="card tl-card">
                <TalentAvatar p={p} size={46} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b className="tl-name">{tr(p.name)}</b>
                  <small className="muted">
                    <bdi>{fmtDay(b.day, lang)}</bdi> · <bdi>{fmtTime(b.time, lang)}</bdi>
                  </small>
                </div>
                <span className={STATUS_CLASS[b.status]}>{tr(STATUS_LABEL[b.status])}</span>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
