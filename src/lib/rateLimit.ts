import { NextResponse } from "next/server";
import { MINUTE_MS } from "@/lib/datetime";
import { readDeviceId } from "@/lib/deviceId";
import { ruleFor, type LimitRule, type RateLimitRuleName } from "@/lib/rateLimitRules";

/**
 * Tiny in-memory fixed-window rate limiter.
 *
 * Per-process only — on a multi-instance deploy each instance keeps its own
 * counters, so the effective limit is `N × instances`. That is an accepted
 * trade-off here (single-instance school deployment); swap the `Map` for Redis
 * / Upstash if the app is ever horizontally scaled.
 */

interface Window {
  count: number;
  resetAt: number;
}

const windows = new Map<string, Window>();
let lastSweep = 0;

/** Drop expired buckets at most once a minute so the Map can't grow unbounded. */
function sweep(now: number): void {
  if (now - lastSweep < MINUTE_MS) return;
  lastSweep = now;
  for (const [key, win] of windows) {
    if (win.resetAt <= now) windows.delete(key);
  }
}

export interface RateLimitResult {
  ok: boolean;
  /** Seconds the caller should wait before retrying (0 when `ok`). */
  retryAfter: number;
}

/** Records one hit against `key`; returns whether it is within `limit` per `windowMs`. */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const win = windows.get(key);
  if (!win || win.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }

  win.count += 1;
  if (win.count > limit) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((win.resetAt - now) / 1000)) };
  }
  return { ok: true, retryAfter: 0 };
}

/**
 * Whether limiting should run. Off under Vitest (so unit tests don't trip it)
 * and when `RATE_LIMIT_DISABLED=1` is set for a local debugging session.
 */
export function rateLimitEnabled(): boolean {
  return !process.env.VITEST && process.env.RATE_LIMIT_DISABLED !== "1";
}

export type HeaderBag =
  | Headers
  | Record<string, string | string[] | undefined>
  | undefined;

/** Best-effort client IP from proxy headers; `"unknown"` when nothing is set. */
export function clientIp(headers: HeaderBag): string {
  const get = (name: string): string | undefined => {
    if (!headers) return undefined;
    if (typeof (headers as Headers).get === "function") {
      return (headers as Headers).get(name) ?? undefined;
    }
    const value = (headers as Record<string, string | string[] | undefined>)[name];
    return Array.isArray(value) ? value[0] : value;
  };

  const forwarded = get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return get("x-real-ip") ?? "unknown";
}

/** Standard 429 response with a `Retry-After` header. */
export function tooManyRequests(retryAfter: number): NextResponse {
  return NextResponse.json(
    { error: "Too many requests. Please slow down and try again shortly." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  );
}

/** One counter to check: `key` is the bucket, `rule` its limit. */
export interface Bucket {
  key: string;
  rule: LimitRule;
}

/** Shorthand for a bucket using the env-resolved limits of `name`. */
export function bucket(key: string, name: RateLimitRuleName): Bucket {
  return { key, rule: ruleFor(name) };
}

function combine(results: RateLimitResult[]): RateLimitResult {
  const blocked = results.filter((result) => !result.ok);
  if (blocked.length === 0) return { ok: true, retryAfter: 0 };
  return { ok: false, retryAfter: Math.max(...blocked.map((result) => result.retryAfter)) };
}

/**
 * Records one hit on every bucket, but only when all of them allow it. A
 * blocked request counts nowhere, so one device hammering after its own limit
 * can't use up the network-wide ceiling its classmates share.
 */
export function checkLimits(buckets: Bucket[]): RateLimitResult {
  const blocked = peekLimits(buckets);
  if (!blocked.ok) return blocked;
  return combine(buckets.map(({ key, rule }) => rateLimit(key, rule.max, rule.windowSec * 1000)));
}

/** Like {@link checkLimits} but without recording a hit. */
export function peekLimits(buckets: Bucket[]): RateLimitResult {
  const now = Date.now();
  return combine(
    buckets.map(({ key, rule }) => {
      const win = windows.get(key);
      if (!win || win.resetAt <= now || win.count < rule.max) return { ok: true, retryAfter: 0 };
      return { ok: false, retryAfter: Math.max(1, Math.ceil((win.resetAt - now) / 1000)) };
    })
  );
}

/**
 * The per-device bucket plus the network-wide per-IP ceiling for `scope`.
 * Requests without a valid `kt-device` cookie share one `nodevice` bucket per
 * IP, so clearing cookies never earns a fresh device allowance.
 */
export function deviceBuckets(
  headers: HeaderBag,
  scope: string,
  rules: { device: RateLimitRuleName; ip: RateLimitRuleName }
): Bucket[] {
  const ip = clientIp(headers);
  const device = readDeviceId(headers) ?? `nodevice:${ip}`;
  return [bucket(`${scope}:dev:${device}`, rules.device), bucket(`${scope}:ip:${ip}`, rules.ip)];
}

/** Records a hit on every bucket and returns a 429 when any is over its limit; `null` when allowed or disabled. */
export function limitOr429(buckets: Bucket[]): NextResponse | null {
  if (!rateLimitEnabled()) return null;
  const result = checkLimits(buckets);
  return result.ok ? null : tooManyRequests(result.retryAfter);
}
