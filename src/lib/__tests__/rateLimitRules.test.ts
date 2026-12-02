import { describe, it, expect } from "vitest";
import { RATE_LIMIT_RULES, ruleFor } from "@/lib/rateLimitRules";

describe("ruleFor()", () => {
  it("uses the default when no env override is set", () => {
    expect(ruleFor("REGISTER_DEVICE", {})).toEqual(RATE_LIMIT_RULES.REGISTER_DEVICE);
  });

  it("applies RATE_LIMIT_<NAME>_MAX and _WINDOW_SEC overrides", () => {
    const env = { RATE_LIMIT_REGISTER_IP_MAX: "250", RATE_LIMIT_REGISTER_IP_WINDOW_SEC: "1800" };
    expect(ruleFor("REGISTER_IP", env)).toEqual({ max: 250, windowSec: 1800 });
  });

  it.each(["", "  ", "0", "-5", "abc", "1.5"])("falls back to the default for %j", (raw) => {
    const env = { RATE_LIMIT_LOGIN_DEVICE_MAX: raw, RATE_LIMIT_LOGIN_DEVICE_WINDOW_SEC: raw };
    expect(ruleFor("LOGIN_DEVICE", env)).toEqual(RATE_LIMIT_RULES.LOGIN_DEVICE);
  });

  it("overrides one field without touching the other", () => {
    expect(ruleFor("CHATBOT", { RATE_LIMIT_CHATBOT_MAX: "5" })).toEqual({ max: 5, windowSec: 60 });
  });
});
