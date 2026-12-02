import { describe, it, expect } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { DEVICE_COOKIE, ensureDeviceCookie, readDeviceId } from "@/lib/deviceId";

const ID = "3f2b8c1e-9a4d-4e7f-8b6a-1c2d3e4f5a6b";

describe("readDeviceId()", () => {
  it("reads the cookie from a Headers object", () => {
    expect(readDeviceId(new Headers({ cookie: `a=1; ${DEVICE_COOKIE}=${ID}; b=2` }))).toBe(ID);
  });

  it("reads the cookie from a NextAuth-style header record", () => {
    expect(readDeviceId({ cookie: `${DEVICE_COOKIE}=${ID}` })).toBe(ID);
  });

  it.each([undefined, {}, { cookie: "other=1" }, { cookie: `${DEVICE_COOKIE}=not-a-uuid` }])(
    "returns null for %j",
    (headers) => {
      expect(readDeviceId(headers)).toBeNull();
    }
  );
});

describe("ensureDeviceCookie()", () => {
  it("issues an httpOnly UUID cookie when the request has none", () => {
    const res = ensureDeviceCookie(new NextRequest("https://example.test/login"), NextResponse.next());
    const cookie = res.cookies.get(DEVICE_COOKIE);
    expect(cookie?.value).toMatch(/^[0-9a-f-]{36}$/);
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.path).toBe("/");
  });

  it("leaves a valid existing cookie alone", () => {
    const req = new NextRequest("https://example.test/login", { headers: { cookie: `${DEVICE_COOKIE}=${ID}` } });
    expect(ensureDeviceCookie(req, NextResponse.next()).cookies.get(DEVICE_COOKIE)).toBeUndefined();
  });

  it("replaces a malformed cookie", () => {
    const req = new NextRequest("https://example.test/login", { headers: { cookie: `${DEVICE_COOKIE}=forged` } });
    expect(ensureDeviceCookie(req, NextResponse.next()).cookies.get(DEVICE_COOKIE)?.value).toMatch(/^[0-9a-f-]{36}$/);
  });
});
