import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { buildActivity, buildSummary, buildTopicMastery, buildWeakTopics } from "@/lib/analytics/learner";
import { lastMonths } from "@/lib/analytics/buckets";

const row = (subject: string, topic: string, day: number, preScore: number | null, postScore: number | null) => ({
  subject,
  topic,
  scheduledAt: new Date(Date.UTC(2026, 10, day)).toISOString(),
  preScore,
  postScore,
});

describe("buildSummary", () => {
  it("averages the gain over sessions where both tests were taken", () => {
    expect(
      buildSummary([row("MATH", "Fractions", 1, 40, 80), row("MATH", "Ratios", 2, 50, 70), row("MATH", "Ratios", 3, 60, null)]),
    ).toEqual({ avgGain: 30, paired: 2 });
  });

  it("has no gain without a paired session", () => {
    expect(buildSummary([row("MATH", "Fractions", 1, 40, null)])).toEqual({ avgGain: null, paired: 0 });
  });
});

describe("buildTopicMastery", () => {
  const series = [
    row("MATH", "Fractions", 1, 40, 80),
    row("MATH", "Fractions", 8, 60, null),
    row("MATH", "Ratios", 2, 50, 70),
    row("SCIENCE", "Cells", 3, null, null),
    row("ENGLISH", "Main idea", 4, 70, null),
  ];

  it("averages each topic, skipping sessions with no test taken", () => {
    const [fractions] = buildTopicMastery(series);
    expect(fractions).toEqual({ subject: "MATH", topic: "Fractions", avgPre: 50, avgPost: 80, avgGain: 40, tests: 2 });
  });

  it("puts the largest gain first and topics without a gain last", () => {
    expect(buildTopicMastery(series).map((t) => t.topic)).toEqual(["Fractions", "Ratios", "Main idea"]);
  });

  it("is empty when no test was taken", () => {
    expect(buildTopicMastery([row("MATH", "Fractions", 1, null, null)])).toEqual([]);
  });
});

describe("buildWeakTopics", () => {
  it("uses the latest session's post-test, falling back to its pre-test", () => {
    const weak = buildWeakTopics([
      row("MATH", "Fractions", 1, 40, 90), // older, strong
      row("MATH", "Fractions", 8, 50, null), // latest: pre only, weak
      row("MATH", "Ratios", 2, 60, 74),
      row("SCIENCE", "Cells", 3, 10, 75), // exactly the threshold: not weak
    ]);
    expect(weak).toEqual([
      { subject: "MATH", topic: "Fractions", latestScore: 50, latestKind: "PRE" },
      { subject: "MATH", topic: "Ratios", latestScore: 74, latestKind: "POST" },
    ]);
  });

  it("lists every weak topic, lowest first", () => {
    const many = Array.from({ length: 8 }, (_, i) => row("MATH", `T${i}`, 1, null, 70 - i));
    const weak = buildWeakTopics(many);
    expect(weak).toHaveLength(8);
    expect(weak[0].latestScore).toBe(63);
  });
});

describe("buildActivity", () => {
  const months = lastMonths(new Date("2026-12-15T04:00:00.000Z"), 2); // Nov, Dec

  it("counts sessions only while enrolled, and classes joined per month", () => {
    const activity = buildActivity(
      [
        {
          enrolledAt: new Date("2026-11-10T00:00:00.000Z"),
          withdrawnAt: new Date("2026-12-05T00:00:00.000Z"),
          completedSessions: [
            { scheduledAt: new Date("2026-11-05T00:00:00.000Z") }, // before joining
            { scheduledAt: new Date("2026-11-20T00:00:00.000Z") },
            { scheduledAt: new Date("2026-12-02T00:00:00.000Z") },
            { scheduledAt: new Date("2026-12-10T00:00:00.000Z") }, // after withdrawing
          ],
        },
        { enrolledAt: new Date("2025-01-01T00:00:00.000Z"), withdrawnAt: null, completedSessions: [] },
      ],
      months,
    );
    expect(activity.map((p) => [p.label, p.sessions, p.classesJoined])).toEqual([
      ["Nov 2026", 1, 1],
      ["Dec 2026", 1, 0],
    ]);
  });
});
