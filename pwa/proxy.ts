import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ROLE_COOKIE } from "@/lib/role";

/** Open to everyone. Everything else is a visitor route and needs a session. */
const PUBLIC = ["/welcome", "/farmer", "/auth", "/offline", "/talent/inbox", "/api/talent/inbox"];
/** Pointless once signed in: send the visitor to the app instead. */
const GUEST_ONLY = ["/welcome", "/auth"];
/** Must stay reachable with a session (OAuth/email callbacks, password reset). */
const AUTH_FLOW = ["/auth/callback", "/auth/reset"];

const under = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Verifies the JWT (and refreshes it when needed). Never trust getSession() on the server.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirect = (to: string) => {
    const res = NextResponse.redirect(new URL(to, request.url));
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (signedIn && under(pathname, GUEST_ONLY) && !under(pathname, AUTH_FLOW)) return redirect("/");
  if (!signedIn && !under(pathname, PUBLIC)) {
    if (pathname === "/") return redirect(request.cookies.get(ROLE_COOKIE)?.value === "farmer" ? "/farmer" : "/welcome");
    return redirect(`/auth?next=${encodeURIComponent(pathname + search)}`);
  }
  return response;
}

export const config = {
  // Skip the Telegram webhook (it has its own secret), static files (incl. the guide's audio clips), the service worker, the manifest and the offline precache list.
  matcher: ["/((?!api/telegram|_next/static|_next/image|icons/|sw\\.js|manifest\\.webmanifest|precache-manifest|.*\\.(?:png|svg|ico|webp|jpg|txt|mp3)$).*)"],
};
