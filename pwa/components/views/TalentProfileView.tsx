"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { money, num } from "@/lib/i18n";
import { isUaeMobile, useStore } from "@/lib/store";
import { useTalentBookings } from "@/lib/useTalentBookings";
import {
  DURATIONS,
  LANG_NAME,
  ROLE_LABEL,
  TALENT_T,
  TIMES,
  bookableDays,
  fmtDay,
  fmtTime,
  getProvider,
  newBookingId,
  placeName,
} from "@/lib/talent";
import { TopBar } from "@/components/ui";
import { Stars, TalentAvatar } from "@/components/talent/TalentUi";

export function TalentProfileView({ id }: { id: string }) {
  const p = getProvider(id)!;
  const router = useRouter();
  const { t, tr, lang, contact, showToast } = useStore();
  const { add } = useTalentBookings();
  const [days] = useState(() => bookableDays());
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [hours, setHours] = useState(2);
  const [meetAt, setMeetAt] = useState(p.meetAt[0]);
  const [name, setName] = useState(contact.name);
  const [phone, setPhone] = useState(contact.phone);
  const [note, setNote] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [sending, setSending] = useState(false);

  const nameOk = name.trim().length >= 2;
  const phoneOk = isUaeMobile(phone);
  const whenOk = Boolean(day && time);
  const total = p.pricePerHour * hours;
  const sep = lang === "ar" ? "، " : ", ";

  const submit = () => {
    if (!nameOk || !phoneOk || !whenOk) {
      setShowErrors(true);
      return;
    }
    setSending(true);
    const booking = {
      id: newBookingId(),
      createdAt: new Date().toISOString(),
      providerId: p.id,
      day,
      time,
      hours,
      meetAt,
      name: name.trim(),
      phone: phone.trim(),
      note: note.trim().slice(0, 300),
      total,
      status: "pending" as const,
    };
    add(booking);
    // Best effort: saves it for the provider's inbox and alerts Telegram when set up. The booking is kept on this device either way.
    fetch("/api/talent/notify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: booking.id, providerId: p.id, day, time, hours, meetAt, note: booking.note, name: booking.name, phone: booking.phone }),
    }).catch(() => undefined);
    showToast(tr(TALENT_T.sent));
    router.push(`/talent/bookings/${booking.id}`);
  };

  return (
    <main className="page">
      <TopBar title={tr(ROLE_LABEL[p.role])} back="/talent" />

      <div className="tl-head">
        <TalentAvatar p={p} size={84} />
        <div style={{ minWidth: 0 }}>
          <h1>{tr(p.name)}</h1>
          <div className="row" style={{ marginTop: 4 }}>
            <Stars value={p.rating} />
            <small className="muted">
              {num(p.reviews, lang)} {tr(TALENT_T.reviews)}
            </small>
          </div>
          <div className="tl-price" style={{ marginTop: 4 }}>
            {money(p.pricePerHour, lang)} <small>{tr(TALENT_T.perHour)}</small>
          </div>
        </div>
      </div>

      <div className="pad">
        <div className="sec" style={{ marginTop: 18 }}>
          <b className="label">{tr(TALENT_T.about)}</b>
          <p className="tl-p">{tr(p.bio)}</p>
          <p className="tl-p muted" style={{ fontSize: 12.5 }}>
            {num(p.years, lang)} {tr(TALENT_T.yearsExp)}
          </p>
        </div>

        <div className="sec" style={{ marginTop: 18 }}>
          <b className="label">{tr(TALENT_T.speaks)}</b>
          <div className="tl-chips">
            {p.languages.map((l) => (
              <span key={l} className="chip">
                {tr(LANG_NAME[l])}
              </span>
            ))}
          </div>
        </div>

        <div className="sec" style={{ marginTop: 18 }}>
          <b className="label">{tr(TALENT_T.offers)}</b>
          <div className="tl-chips">
            {p.offers.map((o) => (
              <span key={o.en} className="chip terra">
                {tr(o)}
              </span>
            ))}
          </div>
        </div>

        <div className="sec" style={{ marginTop: 24 }} id="book">
          <h3>
            {tr(TALENT_T.bookTitle)} {tr(p.name)}
          </h3>

          <label className="f" style={{ marginTop: 12 }}>{tr(TALENT_T.date)}</label>
          <div className="slots" role="radiogroup" aria-label={tr(TALENT_T.date)}>
            {days.map((d) => (
              <button key={d} className={`slot${day === d ? " on" : ""}`} role="radio" aria-checked={day === d} onClick={() => setDay(d)}>
                {fmtDay(d, lang)}
              </button>
            ))}
          </div>

          <label className="f" style={{ marginTop: 14 }}>{tr(TALENT_T.time)}</label>
          <div className="slots" role="radiogroup" aria-label={tr(TALENT_T.time)}>
            {TIMES.map((tm) => (
              <button key={tm} className={`slot${time === tm ? " on" : ""}`} role="radio" aria-checked={time === tm} onClick={() => setTime(tm)}>
                {fmtTime(tm, lang)}
              </button>
            ))}
          </div>
          {showErrors && !whenOk && <p className="err">{tr(TALENT_T.pickTime)}</p>}

          <label className="f" style={{ marginTop: 14 }}>{tr(TALENT_T.duration)}</label>
          <div className="slots" role="radiogroup" aria-label={tr(TALENT_T.duration)}>
            {DURATIONS.map((h) => (
              <button key={h} className={`slot${hours === h ? " on" : ""}`} role="radio" aria-checked={hours === h} onClick={() => setHours(h)}>
                {num(h, lang)} {h === 1 ? tr(TALENT_T.hours1) : tr(TALENT_T.hoursN)}
                <small>{money(p.pricePerHour * h, lang)}</small>
              </button>
            ))}
          </div>

          <label className="f" style={{ marginTop: 14 }}>{tr(TALENT_T.meetPoint)}</label>
          <div className="slots" role="radiogroup" aria-label={tr(TALENT_T.meetPoint)}>
            {p.meetAt.map((m) => (
              <button key={m} className={`slot${meetAt === m ? " on" : ""}`} role="radio" aria-checked={meetAt === m} onClick={() => setMeetAt(m)}>
                {tr(placeName(m))}
              </button>
            ))}
          </div>
          <p className="demo-note" style={{ textAlign: "start" }}>{tr(TALENT_T.meetPointP)}</p>
        </div>

        <div className="sec" style={{ marginTop: 22 }}>
          <b className="label">{tr(TALENT_T.yourDetails)}</b>
          <div style={{ marginTop: 10 }}>
            <label className="f" htmlFor="tl-name">{t("name")}</label>
            <input
              id="tl-name"
              className={`inp${showErrors && !nameOk ? " bad" : ""}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mariam K."
              autoComplete="name"
              aria-invalid={showErrors && !nameOk}
            />
            {showErrors && !nameOk && <p className="err">{t("nameErr")}</p>}
          </div>
          <div style={{ marginTop: 10 }}>
            <label className="f" htmlFor="tl-phone">{t("mobile")}</label>
            <input
              id="tl-phone"
              type="tel"
              inputMode="tel"
              className={`inp${showErrors && !phoneOk ? " bad" : ""}`}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+971 50 123 4567"
              autoComplete="tel"
              aria-invalid={showErrors && !phoneOk}
            />
            {showErrors && !phoneOk && <p className="err">{t("mobileErr")}</p>}
          </div>
          <div style={{ marginTop: 10 }}>
            <label className="f" htmlFor="tl-note">{tr(TALENT_T.note)}</label>
            <textarea
              id="tl-note"
              className="inp"
              rows={2}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={tr(TALENT_T.notePh)}
              style={{ resize: "vertical" }}
            />
          </div>
        </div>

        <div className="sec" style={{ marginTop: 22 }}>
          <b className="label">{tr(TALENT_T.payment)}</b>
          <div className="pay on" style={{ marginTop: 8 }}>
            <span className="radio" />
            <div style={{ flex: 1 }}>
              <div className="row">
                <b>{tr(TALENT_T.payInPerson)}</b>
                <span className="tag test">{tr(TALENT_T.testMode)}</span>
              </div>
              <small>{tr(TALENT_T.payInPersonP)}</small>
            </div>
          </div>
        </div>

        <div className="card tl-sum" style={{ marginTop: 6 }}>
          <span className="muted">
            {tr(TALENT_T.total)}
            <br />
            <small>
              {num(hours, lang)} × {money(p.pricePerHour, lang)}
              {day && `${sep}${fmtDay(day, lang)}`}
            </small>
          </span>
          <b>{money(total, lang)}</b>
        </div>
      </div>

      <div className="sticky-foot">
        <button className="btn full" onClick={submit} disabled={sending} aria-busy={sending}>
          {sending ? tr(TALENT_T.sending) : `${tr(TALENT_T.send)} · ${money(total, lang)}`}
        </button>
      </div>
    </main>
  );
}
