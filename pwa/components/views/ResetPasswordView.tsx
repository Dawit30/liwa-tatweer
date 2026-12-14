"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase/client";
import { TopBar } from "@/components/ui";

/** Reached from the reset email: /auth/callback has already signed the visitor in. */
export function ResetPasswordView() {
  const router = useRouter();
  const { t, userId, hydrated, showToast } = useStore();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError(t("passwordErr"));
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    showToast(t("passwordSaved"));
    router.replace("/");
  }

  return (
    <main className="page entry">
      <TopBar title={t("resetTitle")} back="/auth" left={<span />} />
      {hydrated && !userId ? (
        <div className="empty">
          <p className="err">{t("linkErr")}</p>
          <Link href="/auth" className="btn">{t("backToSignIn")}</Link>
        </div>
      ) : (
        <form className="pad auth" onSubmit={submit} noValidate>
          <label className="f" htmlFor="password">{t("newPassword")}</label>
          <input id="password" type="password" className="inp ltr" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn full" type="submit" disabled={busy} aria-busy={busy}>
            {busy ? t("pleaseWait") : t("savePassword")}
          </button>
        </form>
      )}
    </main>
  );
}
