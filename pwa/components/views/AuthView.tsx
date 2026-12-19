"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase/client";
import { Use } from "@/components/Art";
import { LangToggle } from "@/components/ui";

type Mode = "signin" | "signup" | "forgot";

const GOOGLE = process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Only same-site paths, so ?next= can't send visitors elsewhere. */
const safeNext = (v: string | null) => (v && v.startsWith("/") && !v.startsWith("//") ? v : "/");

export function AuthView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { t } = useStore();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("error") === "link" ? t("linkErr") : "");
  const [sent, setSent] = useState<"confirm" | "reset" | null>(null);

  const callback = (to: string) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(to)}`;
  const switchTo = (m: Mode) => {
    setMode(m);
    setError("");
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setError(t("emailErr"));
    if (mode !== "forgot" && password.length < 8) return setError(t("passwordErr"));
    setBusy(true);
    setError("");
    const auth = supabase().auth;
    try {
      if (mode === "signin") {
        const { error } = await auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace(next);
        router.refresh();
      } else if (mode === "signup") {
        const { data, error } = await auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: callback(next), data: { full_name: name.trim() || undefined } },
        });
        if (error) throw error;
        if (data.session) {
          router.replace(next); // email confirmation is off in this project
          router.refresh();
        } else setSent("confirm");
      } else {
        const { error } = await auth.resetPasswordForEmail(email.trim(), { redirectTo: callback("/auth/reset") });
        if (error) throw error;
        setSent("reset");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("syncErr"));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback(next) } });
    if (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  const header = (
    <header className="hbar">
      <Link href="/welcome" className="logo" aria-label="Hayyak">
        <Use id="palm" width={26} height={30} style={{ color: "var(--green)" }} />
        HAYYAK
      </Link>
      <LangToggle />
    </header>
  );

  if (sent)
    return (
      <main className="page entry">
        {header}
        <div className="empty">
          <div className="empty-art"><Use id="palm" width={44} height={56} style={{ color: "var(--green)" }} /></div>
          <h3>{t("checkEmail")}</h3>
          <p className="muted">{t(sent === "confirm" ? "confirmSent" : "resetSent").replace("{email}", email.trim())}</p>
          <button className="btn ghost" onClick={() => { setSent(null); switchTo("signin"); }}>
            {t("backToSignIn")}
          </button>
        </div>
      </main>
    );

  const title = mode === "signin" ? t("signIn") : mode === "signup" ? t("signUp") : t("resetTitle");

  return (
    <main className="page entry">
      {header}
      <form className="pad auth" onSubmit={submit} noValidate>
        <h1 className="entry-title">{title}</h1>

        {mode === "signup" && (
          <>
            <label className="f" htmlFor="name">{t("fullName")}</label>
            <input id="name" className="inp" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </>
        )}
        <label className="f" htmlFor="email">{t("email")}</label>
        <input id="email" type="email" inputMode="email" className="inp ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        {mode !== "forgot" && (
          <>
            <label className="f" htmlFor="password">{t("password")}</label>
            <input
              id="password"
              type="password"
              className="inp ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              minLength={8}
              required
            />
          </>
        )}
        {mode === "signin" && (
          <button type="button" className="linkish end" onClick={() => switchTo("forgot")}>
            {t("forgotPassword")}
          </button>
        )}

        {error && <p className="err" role="alert">{error}</p>}

        <button className="btn full" type="submit" disabled={busy} aria-busy={busy}>
          {busy ? t("pleaseWait") : mode === "forgot" ? t("sendLink") : title}
        </button>

        {GOOGLE && mode !== "forgot" && (
          <>
            <p className="or"><span>{t("or")}</span></p>
            <button type="button" className="btn ghost full" onClick={google} disabled={busy}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.6 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
                <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z" />
                <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z" />
              </svg>
              {t("withGoogle")}
            </button>
          </>
        )}

        <p className="muted switch">
          {mode === "signin" ? (
            <>
              {t("noAccount")} <button type="button" className="linkish" onClick={() => switchTo("signup")}>{t("signUp")}</button>
            </>
          ) : mode === "signup" ? (
            <>
              {t("haveAccount")} <button type="button" className="linkish" onClick={() => switchTo("signin")}>{t("signIn")}</button>
            </>
          ) : (
            <button type="button" className="linkish" onClick={() => switchTo("signin")}>{t("backToSignIn")}</button>
          )}
        </p>
      </form>
    </main>
  );
}
