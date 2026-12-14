"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { onPop, onRouteChange } from "@/lib/nav";
import { useStore } from "@/lib/store";
import { IconChat, IconFarms, IconHome, IconOrders, IconUser } from "./Art";

/** Entry screens (landing, farmer hand-off, sign-in) and the hub dashboard have no bottom navigation. */
const ENTRY = /^\/(welcome|farmer|auth|hub)(\/|$)/;

function BottomNav({ pathname }: { pathname: string }) {
  const { t, orders, hydrated } = useStore();
  const items = [
    { href: "/", label: t("navHome"), icon: IconHome, active: pathname === "/" },
    { href: "/farms", label: t("navFarms"), icon: IconFarms, active: pathname.startsWith("/farms") || pathname.startsWith("/products") },
    { href: "/orders", label: t("navOrders"), icon: IconOrders, active: pathname.startsWith("/orders"), dot: hydrated && orders.some((o) => o.status < 3) },
    { href: "/assistant", label: t("navFarmer"), icon: IconChat, active: pathname.startsWith("/assistant") },
    { href: "/profile", label: t("navProfile"), icon: IconUser, active: pathname.startsWith("/profile") },
  ];
  return (
    <nav className="bottomnav" aria-label="Main">
      {items.map(({ href, label, icon: Icon, active, dot }) => (
        <Link key={href} href={href} className={active ? "on" : ""} aria-current={active ? "page" : undefined}>
          <span className="ni">
            <Icon size={22} />
            {dot && <i className="ndot" />}
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}

function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const { toast, lang, t } = useStore();
  const scroller = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const chat = pathname.startsWith("/assistant");
  const noNav = chat || ENTRY.test(pathname);
  const wide = pathname.startsWith("/hub"); // tablet layout for hub staff

  useEffect(() => {
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // New page: count it for Back buttons and start at the top of the scroll area.
  useEffect(() => {
    onRouteChange(first.current);
    first.current = false;
    scroller.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <>
      <div className={`device${chat ? " dark" : ""}${wide ? " wide" : ""}`} lang={lang}>
        <div className="status" aria-hidden="true">
          <span>9:41</span>
          <i>
            <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
              <rect x="0" y="7" width="3" height="4" rx="1" />
              <rect x="4.5" y="5" width="3" height="6" rx="1" />
              <rect x="9" y="2.5" width="3" height="8.5" rx="1" />
              <rect x="13.5" y="0" width="3" height="11" rx="1" />
            </svg>
            <svg width="25" height="12" viewBox="0 0 25 12">
              <rect x=".5" y=".5" width="21" height="11" rx="3" fill="none" stroke="currentColor" opacity=".5" />
              <rect x="2" y="2" width="16" height="8" rx="1.8" fill="currentColor" />
              <rect x="22.5" y="4" width="1.8" height="4" rx="1" fill="currentColor" opacity=".5" />
            </svg>
          </i>
        </div>
        <div className={`scroller${noNav && !wide ? " no-nav" : ""}`} ref={scroller} id="main">
          {children}
        </div>
        {!noNav && <BottomNav pathname={pathname} />}
        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
        <div className="homebar" aria-hidden="true" />
      </div>
      <p className="desk-hint">{t("installHint")}</p>
      <ServiceWorker />
    </>
  );
}
