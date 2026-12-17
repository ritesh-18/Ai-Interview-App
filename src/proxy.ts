import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, authEnabled, verifySessionToken } from "@/lib/auth";

/**
 * Sign-in gate for the dashboard, active when ADMIN_PASSWORD is set.
 * Pages redirect to /login; API calls get a 401. The ElevenLabs webhook is
 * exempt (excluded by the matcher) and is protected by its own signature.
 */
export async function proxy(request: NextRequest) {
  if (!authEnabled()) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const isLogin = pathname === "/login";
  const isAuthApi = pathname.startsWith("/api/auth/");
  const signedIn = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (isLogin) {
    return signedIn ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (isAuthApi || signedIn) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });
  }
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!api/webhooks|_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
