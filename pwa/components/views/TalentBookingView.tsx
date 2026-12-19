"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import type { CSSProperties } from "react";
import { money, num } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useTalentBookings } from "@/lib/useTalentBookings";
import { MAP_T } from "@/lib/festivalMap";
import {
  ROLE_LABEL,
  STATUS_CLASS,
  STATUS_LABEL,
  TALENT_T,
  fmtDay,
  fmtTime,
  getProvider,
  placeName,
  type BookingStatus,
} from "@/lib/talent";
import { IconCheck } from "@/components/Art";
import { EmptyState, TopBar } from "@/components/ui";
import { TalentAvatar } from "@/components/talent/TalentUi";

const STEPS = [TALENT_T.stPending, TALENT_T.stAccepted, TALENT_T.stCompleted];
const STEP_OF: Record<BookingStatus, number> = { pending: 0, accepted: 1, completed: 2, declined: 0, cancelled: 0 };

export function TalentBookingView() {
  const { id } = useParams<{ id: string }>();
  const { tr, lang, showToast } = useStore();
  const { bookings, ready, update } = useTalentBookings();
  const b = bookings.find((x) => x.id === id);
  const p = b && getProvider(b.providerId);

  if (!ready) return <main className="page"><TopBar title={tr(TALENT_T.booking)} back="/talent/bookings" /></main>;
  if (!b || !p)
    return (
      <main className="page">
        <TopBar title={tr(TALENT_T.booking)} back="/talent/bookings" />
        <EmptyState title={tr(TALENT_T.notFound)} text={tr(TALENT_T.noBookingsP)}>
          <Link href="/talent" className="btn">
            {tr(TALENT_T.findLocal)}
          </Link>
        </EmptyState>
      </main>
    );

  const step = STEP_OF[b.status];
  const stopped = b.status === "declined" || b.status === "cancelled";
  const progress = stopped ? "0%" : `${(step / (STEPS.length - 1)) * 66.8}%`;
  const message = {
    pending: TALENT_T.pendingP,
    accepted: TALENT_T.acceptedP,
    completed: TALENT_T.completedP,
    declined: TALENT_T.declinedP,
    cancelled: TALENT_T.cancelledP,
  }[b.status];

  return (
    <main className="page">
      <TopBar title={tr(TALENT_T.booking)} back="/talent/bookings" />
      <div className="pad">
        <div className="card" style={{ padding: 16, display: "flex", gap: 12, alignItems: "center" }}>
          <TalentAvatar p={p} size={52} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <b className="tl-name">{tr(p.name)}</b>
            <small className="muted" style={{ display: "block" }}>
              {tr(ROLE_LABEL[p.role])} · <span className="tl-oid">{b.id}</span>
            </small>
          </div>
          <span className={STATUS_CLASS[b.status]}>{tr(STATUS_LABEL[b.status])}</span>
        </div>

        <div className="card" style={{ marginTop: 14, padding: "16px 10px 14px" }}>
          <b className="label" style={{ paddingInlineStart: 6 }}>
            {tr(TALENT_T.status)}
          </b>
          <div className="track tl-track" style={{ marginTop: 14, ["--p" as string]: progress } as CSSProperties}>
            {STEPS.map((s, i) => {
              const cls = stopped ? "tk" : i <= step ? "tk done" : i === step + 1 ? "tk now" : "tk";
              return (
                <div key={s.en} className={cls}>
                  <i>{cls === "tk done" && <IconCheck size={12} color="#fff" />}</i>
                  {tr(s)}
                </div>
              );
            })}
          </div>
          <p className="demo-note" style={{ padding: "12px 6px 0" }}>
            {tr(message)}
          </p>

          {b.synced && (b.status === "pending" || b.status === "accepted") && (
            <p className="demo-note" style={{ padding: "4px 6px 0" }}>{tr(TALENT_T.liveStatus)}</p>
          )}

          {!b.synced && (b.status === "pending" || b.status === "accepted") && (
            <div style={{ padding: "12px 6px 0", display: "flex", flexDirection: "column", gap: 8 }}>
              {b.status === "pending" ? (
                <div className="row">
                  <button className="btn green sm" style={{ flex: 1 }} onClick={() => update(b.id, { status: "accepted" })}>
                    {tr(TALENT_T.demoAccept)}
                  </button>
                  <button className="btn ghost sm" style={{ flex: 1 }} onClick={() => update(b.id, { status: "declined" })}>
                    {tr(TALENT_T.demoDecline)}
                  </button>
                </div>
              ) : (
                <button className="btn green sm full" onClick={() => update(b.id, { status: "completed" })}>
                  {tr(TALENT_T.demoComplete)}
                </button>
              )}
              <p className="demo-note" style={{ marginTop: 0 }}>{tr(TALENT_T.demoNote)}</p>
            </div>
          )}

          {b.status === "completed" && (
            <div style={{ padding: "12px 6px 0", textAlign: "center" }}>
              <b style={{ fontSize: 14 }}>{b.rating ? tr(TALENT_T.thanks) : tr(TALENT_T.rate)}</b>
              <div className="tl-rate" role="radiogroup" aria-label={tr(TALENT_T.rate)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    role="radio"
                    aria-checked={b.rating === n}
                    aria-label={`${n}`}
                    onClick={() => {
                      update(b.id, { rating: n });
                      showToast(tr(TALENT_T.thanks));
                    }}
                  >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill={b.rating && n <= b.rating ? "#E2A93B" : "none"} stroke="#E2A93B" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card" style={{ marginTop: 14, padding: "4px 16px" }}>
          <div className="tl-drow">
            <span className="muted">{tr(TALENT_T.when)}</span>
            <span>
              <bdi>{fmtDay(b.day, lang)}</bdi> · <bdi>{fmtTime(b.time, lang)}</bdi> · <bdi>{num(b.hours, lang)} {b.hours === 1 ? tr(TALENT_T.hours1) : tr(TALENT_T.hoursN)}</bdi>
            </span>
          </div>
          <div className="tl-drow">
            <span className="muted">{tr(TALENT_T.where)}</span>
            <span>{tr(placeName(b.meetAt))}</span>
          </div>
          <div className="tl-drow">
            <span className="muted">{tr(TALENT_T.payment)}</span>
            <span>
              {tr(TALENT_T.payInPerson)} <span className="tag test">{tr(TALENT_T.testMode)}</span>
            </span>
          </div>
          <div className="tl-drow">
            <span className="muted">{tr(TALENT_T.total)}</span>
            <span>{money(b.total, lang)}</span>
          </div>
        </div>

        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10, paddingBottom: 24 }}>
          <Link className="btn ghost sm full" href={`/map?to=${encodeURIComponent(b.meetAt)}`}>
            {tr(TALENT_T.openMap)}
          </Link>
          {(b.status === "pending" || b.status === "accepted") && (
            <button className="btn ghost sm full" style={{ color: "var(--danger)", borderColor: "var(--danger)" }} onClick={() => {
                update(b.id, { status: "cancelled" });
                if (b.synced)
                  fetch("/api/talent/status", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: b.id }) }).catch(() => undefined);
              }}>
              {tr(TALENT_T.cancel)}
            </button>
          )}
          {(stopped || b.status === "completed") && (
            <Link className="btn sm full" href="/talent">
              {tr(TALENT_T.bookAgain)}
            </Link>
          )}
          <p className="demo-note">{tr(MAP_T.approx)}</p>
        </div>
      </div>
    </main>
  );
}
