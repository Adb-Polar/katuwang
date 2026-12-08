import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { buildActivity, buildMastery, buildWeakTopics, WEAK_TOPIC_LIMIT } from "@/lib/analytics/learner";
import { lastMonths } from "@/lib/analytics/buckets";

const row = (subject: string, topic: string, day: number, preScore: number | null, postScore: number | null) => ({
  subject,
  topic,
  scheduledAt: new Date(Date.UTC(2026, 10, day)).toISOString(),
  preScore,
  postScore,
});

describe("buildMastery", () => {
  const series = [
    row("MATH", "Fractions", 1, 40, 80),
    row("MATH", "Fractions", 8, 60, null),
    row("MATH", "Ratios", 2, 50, 70),
    row("SCIENCE", "Cells", 3, null, null),
  ];

  it("averages each subject, gain from paired sessions only", () => {
    const { bySubject } = buildMastery(series);
    expect(bySubject).toEqual([{ subject: "MATH", avgPre: 50, avgPost: 75, avgGain: 30, tests: 3 }]);
  });

  it("groups by subject and topic, skipping sessions with no test taken", () => {
    const { byTopic } = buildMastery(series);
    expect(byTopic.map((t) => [t.topic, t.avgGain, t.tests])).toEqual([
      ["Fractions", 40, 2],
      ["Ratios", 20, 1],
    ]);
  });

  it("is empty when no test was taken", () => {
    expect(buildMastery([row("MATH", "Fractions", 1, null, null)])).toEqual({ bySubject: [], byTopic: [] });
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

  it(`lists at most ${WEAK_TOPIC_LIMIT}, lowest first`, () => {
    const many = Array.from({ length: 8 }, (_, i) => row("MATH", `T${i}`, 1, null, 70 - i));
    const weak = buildWeakTopics(many);
    expect(weak).toHaveLength(WEAK_TOPIC_LIMIT);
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
