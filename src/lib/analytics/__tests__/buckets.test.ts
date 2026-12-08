import { describe, it, expect } from "vitest";
import { bucketIndex, lastMonths, lastWeeks } from "@/lib/analytics/buckets";

// 2026-12-01 00:30 PHT is still 2026-11-30 in UTC.
const EARLY_DEC_PHT = new Date("2026-11-30T16:30:00.000Z");

describe("lastMonths", () => {
  it("ends with the school-time month of now, oldest first", () => {
    const months = lastMonths(EARLY_DEC_PHT, 3);
    expect(months.map((m) => m.label)).toEqual(["Oct 2026", "Nov 2026", "Dec 2026"]);
    expect(months[2].start.toISOString()).toBe("2026-11-30T16:00:00.000Z");
  });

  it("crosses a year boundary", () => {
    expect(lastMonths(new Date("2027-01-15T04:00:00.000Z"), 2).map((m) => m.key)).toEqual(["2026-12", "2027-01"]);
  });
});

describe("lastWeeks", () => {
  it("starts each week on a school-time Monday", () => {
    // Sunday 2026-12-06 PHT → the current week started Monday 2026-11-30.
    const weeks = lastWeeks(new Date("2026-12-06T10:00:00.000Z"), 2);
    expect(weeks.map((w) => w.key)).toEqual(["2026-11-23", "2026-11-30"]);
    expect(weeks[1].start.toISOString()).toBe("2026-11-29T16:00:00.000Z");
  });
});

describe("bucketIndex", () => {
  const months = lastMonths(EARLY_DEC_PHT, 2);

  it("uses inclusive starts and exclusive ends", () => {
    expect(bucketIndex(months, months[1].start)).toBe(1);
    expect(bucketIndex(months, new Date(months[1].start.getTime() - 1))).toBe(0);
    expect(bucketIndex(months, months[1].end)).toBe(-1);
  });
});
