import { positiveInt } from "@/lib/envNumber";

/** How many requests a bucket lets through per window. */
export interface LimitRule {
  max: number;
  windowSec: number;
}

/**
 * Default limit for every rate-limited route. Each one can be overridden with
 * `RATE_LIMIT_<NAME>_MAX` and `RATE_LIMIT_<NAME>_WINDOW_SEC`
 * (e.g. `RATE_LIMIT_REGISTER_DEVICE_MAX=5`, `RATE_LIMIT_REGISTER_DEVICE_WINDOW_SEC=3600`).
 *
 * `*_DEVICE` buckets are per browser (the `kt-device` cookie, falling back to
 * the IP when there is none) and stay tight. `*_IP` buckets are a network-wide
 * ceiling sized for a whole classroom on one school Wi-Fi.
 */
export const RATE_LIMIT_RULES = {
  // Sign-in: failed attempts only.
  LOGIN_DEVICE: { max: 10, windowSec: 600 },
  LOGIN_IP: { max: 100, windowSec: 600 },

  REGISTER_DEVICE: { max: 5, windowSec: 3600 },
  REGISTER_IP: { max: 100, windowSec: 3600 },

  // Forgot-password, recovery code and reset-link validation.
  RECOVERY_DEVICE: { max: 10, windowSec: 900 },
  RECOVERY_IP: { max: 100, windowSec: 900 },
  RECOVERY_ACCOUNT: { max: 3, windowSec: 900 },
  RECOVERY_RESEND: { max: 1, windowSec: 60 },

  RESET_PASSWORD_DEVICE: { max: 10, windowSec: 900 },
  RESET_PASSWORD_IP: { max: 100, windowSec: 900 },

  VERIFY_EMAIL_DEVICE: { max: 10, windowSec: 900 },
  VERIFY_EMAIL_IP: { max: 100, windowSec: 900 },
  VERIFY_EMAIL_EMAIL: { max: 5, windowSec: 900 },

  RESEND_VERIFY_DEVICE: { max: 5, windowSec: 900 },
  RESEND_VERIFY_IP: { max: 50, windowSec: 900 },
  RESEND_VERIFY_EMAIL: { max: 3, windowSec: 900 },

  CONTACT_DEVICE: { max: 5, windowSec: 3600 },
  CONTACT_IP: { max: 50, windowSec: 3600 },

  // Signed-in routes, keyed by user ID.
  ACCOUNT_DELETE: { max: 5, windowSec: 900 },
  RECOVERY_EMAIL_SEND: { max: 3, windowSec: 900 },
  RECOVERY_EMAIL_VERIFY: { max: 10, windowSec: 900 },
  CHATBOT: { max: 20, windowSec: 60 },
  SEARCH: { max: 40, windowSec: 60 },
} as const satisfies Record<string, LimitRule>;

export type RateLimitRuleName = keyof typeof RATE_LIMIT_RULES;

/** The rule's limits after applying env overrides; bad or missing values keep the default. */
export function ruleFor(
  name: RateLimitRuleName,
  env: Record<string, string | undefined> = process.env
): LimitRule {
  const defaults = RATE_LIMIT_RULES[name];
  const prefix = `RATE_LIMIT_${name}`;
  return {
    max: positiveInt(env[`${prefix}_MAX`], defaults.max),
    windowSec: positiveInt(env[`${prefix}_WINDOW_SEC`], defaults.windowSec),
  };
}
