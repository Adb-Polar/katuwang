import type { NextRequest, NextResponse } from "next/server";
import type { HeaderBag } from "@/lib/rateLimit";

/**
 * Anonymous per-browser identifier used only to key rate limits, so students
 * behind one school Wi-Fi IP don't share a single bucket. It is a random UUID,
 * never linked to an account, and carries no personal data (RA 10173).
 */
export const DEVICE_COOKIE = "kt-device";

const ONE_YEAR_SEC = 365 * 24 * 60 * 60;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function cookieHeader(headers: HeaderBag): string | undefined {
  if (!headers) return undefined;
  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get("cookie") ?? undefined;
  }
  const value = (headers as Record<string, string | string[] | undefined>).cookie;
  return Array.isArray(value) ? value.join("; ") : value;
}

export function isDeviceId(value: string | undefined | null): value is string {
  return !!value && UUID_PATTERN.test(value);
}

/** The request's device ID, or `null` when the cookie is missing or malformed. */
export function readDeviceId(headers: HeaderBag): string | null {
  const header = cookieHeader(headers);
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === DEVICE_COOKIE) {
      const value = decodeURIComponent(rest.join("="));
      return isDeviceId(value) ? value : null;
    }
  }
  return null;
}

/** Issues a fresh device cookie on `res` unless the request already carries a valid one. */
export function ensureDeviceCookie(req: NextRequest, res: NextResponse): NextResponse {
  if (isDeviceId(req.cookies.get(DEVICE_COOKIE)?.value)) return res;
  res.cookies.set(DEVICE_COOKIE, crypto.randomUUID(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR_SEC,
  });
  return res;
}
