import { NextRequest, NextResponse } from "next/server";
import { bucket, checkLimits, deviceBuckets, rateLimitEnabled, tooManyRequests } from "@/lib/rateLimit";

export const RECOVERY_COOKIE = "kt-recovery";
export const RESET_COOKIE = "kt-password-reset";
export const RESET_COOKIE_PATH = "/api/auth/reset-password";
export const OWNERSHIP_SENT = "Check your selected inbox for a verification code. Enter the code to continue.";
export function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
export function recoveryLimit(req: NextRequest, scope: string, key?: string, cooldown = false, cooldownScope = "") {
  if (!rateLimitEnabled()) return null;
  const buckets = deviceBuckets(req.headers, scope, { device: "RECOVERY_DEVICE", ip: "RECOVERY_IP" });
  if (key) buckets.push(bucket(`${scope}:key:${key}`, "RECOVERY_ACCOUNT"));
  const limited = checkLimits(buckets);
  if (!limited.ok) return tooManyRequests(limited.retryAfter);
  if (key && cooldown) {
    const resend = checkLimits([bucket(`${scope}:resend:${key}:${cooldownScope}`, "RECOVERY_RESEND")]);
    if (!resend.ok) return tooManyRequests(resend.retryAfter);
  }
  return null;
}
export function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  return `${local[0]}***@${domain}`;
}
