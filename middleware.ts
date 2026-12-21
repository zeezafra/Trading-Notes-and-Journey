import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, authConfigured, expectedToken, safeEqual } from "@/lib/auth";

// Every page except /login requires the session cookie.
// If the env vars are missing, the site stays CLOSED instead of opening to everyone.
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (pathname === "/login") return NextResponse.next();

  if (!authConfigured()) {
    return new NextResponse(
      "Login is not configured. Set SITE_PASSWORD and SESSION_SECRET (see .env.example).",
      { status: 503 },
    );
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value ?? "";
  if (token && safeEqual(token, await expectedToken())) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  if (pathname !== "/") url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)"],
};
