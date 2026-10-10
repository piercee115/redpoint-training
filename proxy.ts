import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // If user visits /login while authenticated (and not redeeming an invite or reading a reason/logout notice),
  // redirect immediately to root
  if (pathname === "/login" || pathname.startsWith("/login/")) {
    const hasInvite = searchParams.has("invite");
    const hasReason = searchParams.has("reason");
    const hasFrom = searchParams.has("from");
    const sessionCookie =
      request.cookies.get("better-auth.session_token") ||
      request.cookies.get("__Secure-better-auth.session_token");

    if (sessionCookie?.value && !hasInvite && !hasReason && !hasFrom) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
  ],
};
