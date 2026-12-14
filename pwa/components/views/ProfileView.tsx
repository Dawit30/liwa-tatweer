"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { getProfile, updateProfile } from "@/lib/db";
import { isHubStaff } from "@/lib/hub";
import { isUaeMobile, useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase/client";
import { IconUser } from "@/components/Art";
import { LangToggle, TopBar } from "@/components/ui";

export function ProfileView() {
  const { t, userId, signOut, showToast } = useStore();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [staff, setStaff] = useState(false);
  const phoneOk = !phone.trim() || isUaeMobile(phone);

  useEffect(() => {
    if (!userId) return;
    supabase().auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
    getProfile(userId)
      .then((p) => {
        setName(p?.full_name ?? "");
        setPhone(p?.phone ?? "");
      })
      .catch(() => showToast(t("syncErr")));
    isHubStaff().then(setStaff, () => undefined);
  }, [userId, showToast, t]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!userId || !phoneOk) return;
    setBusy(true);
    try {
      await updateProfile(userId, { full_name: name.trim() || null, phone: phone.trim() || null });
      showToast(t("saved"));
    } catch {
      showToast(t("syncErr"));
    } finally {
      setBusy(false);
    }
  }

  async function out() {
    setBusy(true);
    await signOut();
    // Full load so the proxy sees the cleared session cookies.
    window.location.replace("/welcome");
  }

  return (
    <main className="page">
      <TopBar title={t("profile")} back="/" />
      <form className="pad auth" onSubmit={save} noValidate>
        <div className="row" style={{ gap: 12, marginBottom: 6 }}>
          <span className="role-ic"><IconUser size={26} color="var(--green)" /></span>
          <div style={{ minWidth: 0 }}>
            <b>{name || t("profile")}</b>
            <div className="muted ltr" style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis" }}>{email}</div>
          </div>
        </div>
        <label className="f" htmlFor="name">{t("fullName")}</label>
        <input id="name" className="inp" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        <label className="f" htmlFor="phone">{t("mobile")}</label>
        <input id="phone" type="tel" inputMode="tel" className={`inp${phoneOk ? "" : " bad"}`} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+971 50 123 4567" autoComplete="tel" aria-invalid={!phoneOk} />
        {!phoneOk && <p className="err">{t("mobileErr")}</p>}
        <div className="row between" style={{ marginTop: 6 }}>
          <span className="f" style={{ margin: 0 }}>{t("language")}</span>
          <LangToggle />
        </div>
        <button className="btn full" type="submit" disabled={busy || !phoneOk}>{t("save")}</button>
        {staff && (
          <Link href="/hub" className="btn green full">
            {t("hubOpenDash")}
          </Link>
        )}
        <button className="btn ghost full" type="button" onClick={out} disabled={busy}>{t("signOut")}</button>
      </form>
    </main>
  );
}
