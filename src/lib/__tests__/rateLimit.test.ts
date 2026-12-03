import { describe, it, expect, vi, afterEach } from "vitest";
import { rateLimit, clientIp, checkLimits, peekLimits, deviceBuckets } from "@/lib/rateLimit";

afterEach(() => {
  vi.useRealTimers();
});

describe("rateLimit()", () => {
  it("allows exactly `limit` hits per window, then blocks", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 3; i++) {
      expect(rateLimit(key, 3, 60_000).ok).toBe(true);
    }
    const blocked = rateLimit(key, 3, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });

  it("resets after the window elapses", () => {
    vi.useFakeTimers();
    const key = `test:${Math.random()}`;
    expect(rateLimit(key, 1, 1_000).ok).toBe(true);
    expect(rateLimit(key, 1, 1_000).ok).toBe(false);

    vi.advanceTimersByTime(1_001);
    expect(rateLimit(key, 1, 1_000).ok).toBe(true);
  });

  it("keys are independent", () => {
    const a = `test:a:${Math.random()}`;
    const b = `test:b:${Math.random()}`;
    expect(rateLimit(a, 1, 60_000).ok).toBe(true);
    expect(rateLimit(a, 1, 60_000).ok).toBe(false);
    expect(rateLimit(b, 1, 60_000).ok).toBe(true);
  });
});

describe("clientIp()", () => {
  it("reads the first x-forwarded-for entry from a Headers object", () => {
    const h = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(clientIp(h)).toBe("203.0.113.7");
  });

  it("reads x-forwarded-for from a plain header bag", () => {
    expect(clientIp({ "x-forwarded-for": "198.51.100.4" })).toBe("198.51.100.4");
  });

  it("falls back to x-real-ip, then 'unknown'", () => {
    expect(clientIp({ "x-real-ip": "198.51.100.9" })).toBe("198.51.100.9");
    expect(clientIp({})).toBe("unknown");
    expect(clientIp(undefined)).toBe("unknown");
  });
});

describe("checkLimits() / peekLimits()", () => {
  const rule = (max: number) => ({ max, windowSec: 60 });

  it("blocks once any bucket is over its limit and reports the longest wait", () => {
    const tight = { key: `t:${Math.random()}`, rule: rule(1) };
    const loose = { key: `l:${Math.random()}`, rule: rule(10) };
    expect(checkLimits([tight, loose]).ok).toBe(true);
    const blocked = checkLimits([tight, loose]);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });

  it("a blocked request does not count toward the other buckets", () => {
    const ip = { key: `ip:${Math.random()}`, rule: rule(3) };
    const spammer = { key: `dev:a:${Math.random()}`, rule: rule(1) };
    expect(checkLimits([spammer, ip]).ok).toBe(true);
    for (let i = 0; i < 10; i++) expect(checkLimits([spammer, ip]).ok).toBe(false);
    // The shared ceiling still has its 2 remaining slots for other devices.
    expect(checkLimits([{ key: `dev:b:${Math.random()}`, rule: rule(5) }, ip]).ok).toBe(true);
    expect(checkLimits([{ key: `dev:c:${Math.random()}`, rule: rule(5) }, ip]).ok).toBe(true);
    expect(checkLimits([{ key: `dev:d:${Math.random()}`, rule: rule(5) }, ip]).ok).toBe(false);
  });

  it("peek never records a hit", () => {
    const b = { key: `p:${Math.random()}`, rule: rule(1) };
    for (let i = 0; i < 5; i++) expect(peekLimits([b]).ok).toBe(true);
    checkLimits([b]);
    expect(peekLimits([b]).ok).toBe(false);
  });
});

describe("deviceBuckets()", () => {
  const ID = "3f2b8c1e-9a4d-4e7f-8b6a-1c2d3e4f5a6b";

  it("keys the device bucket by cookie and the ceiling by IP", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.5", cookie: `kt-device=${ID}` });
    const keys = deviceBuckets(headers, "register", { device: "REGISTER_DEVICE", ip: "REGISTER_IP" }).map((b) => b.key);
    expect(keys).toEqual([`register:dev:${ID}`, "register:ip:203.0.113.5"]);
  });

  it("gives two devices on one network separate device buckets", () => {
    const scope = `s${Math.random()}`;
    const rules = { device: "REGISTER_DEVICE", ip: "REGISTER_IP" } as const;
    const a = deviceBuckets(new Headers({ "x-forwarded-for": "198.51.100.1", cookie: `kt-device=${ID}` }), scope, rules);
    const b = deviceBuckets(
      new Headers({ "x-forwarded-for": "198.51.100.1", cookie: "kt-device=11111111-2222-4333-8444-555555555555" }),
      scope,
      rules
    );
    for (let i = 0; i < 5; i++) expect(checkLimits(a).ok).toBe(true);
    expect(checkLimits(a).ok).toBe(false);
    expect(checkLimits(b).ok).toBe(true);
  });

  it("puts cookie-less requests in one shared bucket per IP", () => {
    const keys = deviceBuckets(new Headers({ "x-forwarded-for": "192.0.2.7" }), "contact", {
      device: "CONTACT_DEVICE",
      ip: "CONTACT_IP",
    }).map((b) => b.key);
    expect(keys[0]).toBe("contact:dev:nodevice:192.0.2.7");
  });
});
