"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { money, num } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { ROLE_LABEL, STATUS_CLASS, STATUS_LABEL, TALENT_T, fmtDay, fmtTime, getProvider, placeName, type BookingStatus } from "@/lib/talent";
import { EmptyState, LangToggle, SampleTag } from "@/components/ui";
import { TalentAvatar } from "@/components/talent/TalentUi";

interface InboxRow {
  id: string;
  day: string;
  start_time: string;
  hours: number;
  meet_at: string;
  visitor_name: string;
  visitor_phone: string;
  note: string;
  total: number;
  status: BookingStatus;
}

/** Provider's inbox, opened from their secret link (no sign-in). */
export function TalentInboxView({ id }: { id: string }) {
  const p = getProvider(id)!;
  const key = useSearchParams().get("key") ?? "";
  const { tr, lang, showToast } = useStore();
  const [rows, setRows] = useState<InboxRow[] | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/talent/inbox?provider=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`, { cache: "no-store" }).catch(() => null);
    if (!res || !res.ok) {
      setDenied(true);
      return;
    }
    setDenied(false);
    setRows(((await res.json()) as { bookings: InboxRow[] }).bookings);
  }, [id, key]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const act = async (bookingId: string, status: "accepted" | "declined" | "completed") => {
    setBusy(bookingId);
    const res = await fetch("/api/talent/inbox", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: id, key, id: bookingId, status }),
    }).catch(() => null);
    setBusy("");
    if (res?.ok) {
      setRows((list) => list?.map((r) => (r.id === bookingId ? { ...r, status } : r)) ?? null);
      showToast(tr(STATUS_LABEL[status]));
    } else load();
  };

  return (
    <main className="page">
      <div className="topbar">
        <h1 className="ptitle">{tr(TALENT_T.inbox)}</h1>
        <div className="row">
          <SampleTag />
          <LangToggle />
        </div>
      </div>

      <div className="pad">
        <div className="card" style={{ padding: 14, display: "flex", gap: 12, alignItems: "center" }}>
          <TalentAvatar p={p} size={52} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <small className="muted">{tr(TALENT_T.inboxFor)}</small>
            <b className="tl-name" style={{ display: "block" }}>{tr(p.name)}</b>
            <small className="muted">{tr(ROLE_LABEL[p.role])}</small>
          </div>
          <button className="btn ghost sm" onClick={load}>
            {tr(TALENT_T.refresh)}
          </button>
        </div>
      </div>

      {denied ? (
        <EmptyState title={tr(TALENT_T.inboxDenied)} text={tr(TALENT_T.inboxDeniedP)} />
      ) : rows && !rows.length ? (
        <EmptyState title={tr(TALENT_T.inboxEmpty)} text={tr(TALENT_T.inboxEmptyP)} />
      ) : (
        <div className="tl-list" style={{ paddingTop: 14 }}>
          {rows?.map((r) => (
            <div key={r.id} className="card" style={{ padding: "12px 16px" }}>
              <div className="row between">
                <b style={{ fontSize: 15 }}>{r.visitor_name}</b>
                <span className={STATUS_CLASS[r.status]}>{tr(STATUS_LABEL[r.status])}</span>
              </div>
              <div className="tl-drow">
                <span className="muted">{tr(TALENT_T.when)}</span>
                <span>
                  <bdi>{fmtDay(r.day, lang)}</bdi> · <bdi>{fmtTime(r.start_time, lang)}</bdi> ·{" "}
                  <bdi>
                    {num(r.hours, lang)} {r.hours === 1 ? tr(TALENT_T.hours1) : tr(TALENT_T.hoursN)}
                  </bdi>
                </span>
              </div>
              <div className="tl-drow">
                <span className="muted">{tr(TALENT_T.where)}</span>
                <span>{tr(placeName(r.meet_at))}</span>
              </div>
              <div className="tl-drow">
                <span className="muted">{tr(TALENT_T.total)}</span>
                <span>{money(r.total, lang)}</span>
              </div>
              {r.note && <p className="tl-p" style={{ fontSize: 13 }}>“{r.note}”</p>}
              <div className="row" style={{ marginTop: 10, flexWrap: "wrap" }}>
                <a className="btn ghost sm" href={`tel:${r.visitor_phone.replace(/[^\d+]/g, "")}`} style={{ direction: "ltr" }}>
                  {tr(TALENT_T.call)} {r.visitor_phone}
                </a>
                {r.status === "pending" && (
                  <>
                    <button className="btn green sm" disabled={busy === r.id} onClick={() => act(r.id, "accepted")}>
                      {tr(TALENT_T.accept)}
                    </button>
                    <button className="btn ghost sm" disabled={busy === r.id} onClick={() => act(r.id, "declined")}>
                      {tr(TALENT_T.decline)}
                    </button>
                  </>
                )}
                {r.status === "accepted" && (
                  <button className="btn green sm" disabled={busy === r.id} onClick={() => act(r.id, "completed")}>
                    {tr(TALENT_T.markDone)}
                  </button>
                )}
              </div>
              <small className="muted tl-oid" style={{ display: "block", marginTop: 8, fontWeight: 500 }}>{r.id}</small>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
