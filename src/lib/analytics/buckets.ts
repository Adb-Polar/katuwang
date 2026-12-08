import { DAY_MS, HOUR_MS } from "@/lib/datetime";

/**
 * Calendar buckets for the learner/tutor dashboard charts, in school time.
 * Asia/Manila is a fixed UTC+08:00 (no DST), so shifting by 8 hours and reading
 * the UTC fields gives the school-local calendar date on any server timezone.
 */
const SCHOOL_OFFSET_MS = 8 * HOUR_MS;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const toSchoolClock = (d: Date) => new Date(d.getTime() + SCHOOL_OFFSET_MS);
const fromSchoolClock = (d: Date) => new Date(d.getTime() - SCHOOL_OFFSET_MS);

export interface Bucket {
  /** Stable key, e.g. "2026-11" or "2026-11-23". */
  key: string;
  /** Short axis label, e.g. "Nov 2026" or "Nov 23". */
  label: string;
  /** Inclusive start (UTC instant of school-local midnight). */
  start: Date;
  /** Exclusive end. */
  end: Date;
}

/** The last `count` school-calendar months, oldest first, ending with the month of `now`. */
export function lastMonths(now: Date, count: number): Bucket[] {
  const local = toSchoolClock(now);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  return Array.from({ length: count }, (_, i) => {
    const offset = count - 1 - i;
    const startLocal = new Date(Date.UTC(year, month - offset, 1));
    const endLocal = new Date(Date.UTC(year, month - offset + 1, 1));
    const m = startLocal.getUTCMonth();
    const y = startLocal.getUTCFullYear();
    return {
      key: `${y}-${String(m + 1).padStart(2, "0")}`,
      label: `${MONTH_NAMES[m]} ${y}`,
      start: fromSchoolClock(startLocal),
      end: fromSchoolClock(endLocal),
    };
  });
}

/** The last `count` Monday-to-Sunday school weeks, oldest first, ending with the week of `now`. */
export function lastWeeks(now: Date, count: number): Bucket[] {
  const local = toSchoolClock(now);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const daysSinceMonday = (local.getUTCDay() + 6) % 7;
  const thisMonday = midnight - daysSinceMonday * DAY_MS;
  return Array.from({ length: count }, (_, i) => {
    const startLocal = new Date(thisMonday - (count - 1 - i) * 7 * DAY_MS);
    const endLocal = new Date(startLocal.getTime() + 7 * DAY_MS);
    const m = startLocal.getUTCMonth();
    const d = startLocal.getUTCDate();
    return {
      key: `${startLocal.getUTCFullYear()}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      label: `${MONTH_NAMES[m]} ${d}`,
      start: fromSchoolClock(startLocal),
      end: fromSchoolClock(endLocal),
    };
  });
}

/** Index of the bucket holding `at`, or -1 when it falls outside every bucket. */
export function bucketIndex(buckets: Bucket[], at: Date): number {
  const t = at.getTime();
  return buckets.findIndex((b) => t >= b.start.getTime() && t < b.end.getTime());
}
