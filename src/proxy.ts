import { withAuth, type NextRequestWithAuth } from "next-auth/middleware";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { ensureDeviceCookie } from "@/lib/deviceId";

const PROTECTED_PREFIXES = ["/dashboard", "/admin", "/tutor", "/learner"];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

const authProxy = withAuth(
  function proxy(req) {
    const { token } = req.nextauth;
    const pathname = req.nextUrl.pathname;

    // Account no longer active (suspended / banned / role revoked mid-session).
    // `token.status` is refreshed by the NextAuth `jwt` callback every few
    // minutes, so this cuts a moderated user off without waiting for expiry.
    if (token?.status && token.status !== "ACTIVE") {
      const url = new URL("/login", req.url);
      url.searchParams.set("reason", "account-inactive");
      return NextResponse.redirect(url);
    }

    // Role-based route guards
    const superAdminOnly = pathname.startsWith("/admin/admins") || pathname.startsWith("/admin/audit-log");
    if (superAdminOnly && token?.role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }

    if (
      pathname.startsWith("/admin") &&
      token?.role !== "ADMIN" &&
      token?.role !== "SUPER_ADMIN"
    ) {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }

    if (pathname.startsWith("/tutor") && token?.role !== "STUDENT_TUTOR") {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }

    if (pathname.startsWith("/learner") && token?.role !== "STUDENT_LEARNER") {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token, // Must be authenticated
    },
  },
);

/**
 * Portal pages go through the NextAuth guard; every page (public ones too)
 * gets the anonymous `kt-device` cookie that keys per-device rate limits.
 */
export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  const result = isProtected(req.nextUrl.pathname)
    ? await authProxy(req as NextRequestWithAuth, event)
    : undefined;
  const response = result instanceof NextResponse ? result : NextResponse.next();
  return ensureDeviceCookie(req, response);
}

// Every page route; API calls, Next assets and static files are skipped.
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt|xml|webmanifest)$).*)"],
};
