import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import {
  buildClassOutcomes,
  buildEnrollmentTrend,
  buildFillRates,
  buildHardestQuestions,
  buildTopicEffectiveness,
  buildTutorSummary,
  buildWorkload,
  type ClassInput,
} from "@/lib/analytics/tutor";
import { MIN_SAMPLE } from "@/lib/analytics/constants";
import { lastMonths, lastWeeks } from "@/lib/analytics/buckets";

type Attempt = ClassInput["sessions"][number]["test"] extends infer T ? (T extends { attempts: (infer A)[] } ? A : never) : never;

const attempt = (learnerId: string, kind: "PRE" | "POST", scorePercent: number, correct: Record<string, boolean> = {}): Attempt => ({
  learnerId,
  kind,
  scorePercent,
  items: Object.entries(correct).map(([questionId, isCorrect]) => ({ questionId, isCorrect })),
});

const session = (
  topic: string,
  attempts: Attempt[],
  overrides: Partial<ClassInput["sessions"][number]> = {},
): ClassInput["sessions"][number] => ({
  topic,
  scheduledAt: new Date("2026-12-02T02:00:00.000Z"),
  duration: 90,
  status: "COMPLETED",
  test: {
    status: "PUBLISHED",
    questions: [
      { questionId: "q1", question: { prompt: "[Fractions] What is 1/2 + 1/4?", topic: "Fractions" } },
      { questionId: "q2", question: { prompt: "Simplify 2/4.", topic: "Fractions" } },
    ],
    attempts,
  },
  ...overrides,
});

const klass = (overrides: Partial<ClassInput> = {}): ClassInput => ({
  code: "CLS-1",
  subject: "MATH",
  status: "SCHEDULED",
  maxStudents: 4,
  enrollments: [],
  sessions: [],
  ...overrides,
});

describe("buildTopicEffectiveness", () => {
  it("averages paired learners only, so post − pre matches the gain", () => {
    const [row] = buildTopicEffectiveness([
      klass({
        sessions: [
          session("Fractions", [
            attempt("a", "PRE", 40), attempt("a", "POST", 80),
            attempt("b", "PRE", 50), attempt("b", "POST", 70),
            attempt("c", "PRE", 60), attempt("c", "POST", 60),
            attempt("d", "PRE", 0), // no post-test: left out
          ]),
        ],
      }),
    ]);
    expect(row).toEqual({ subject: "MATH", topic: "Fractions", sessions: 1, paired: 3, avgPre: 50, avgPost: 70, avgGain: 20 });
  });

  it(`hides averages under ${MIN_SAMPLE} paired learners`, () => {
    const [row] = buildTopicEffectiveness([
      klass({ sessions: [session("Fractions", [attempt("a", "PRE", 40), attempt("a", "POST", 80)])] }),
    ]);
    expect(row).toMatchObject({ paired: 1, avgPre: null, avgPost: null, avgGain: null });
  });

  it("skips draft tests and sessions with no test", () => {
    const draft = session("Fractions", []);
    draft.test!.status = "DRAFT";
    expect(buildTopicEffectiveness([klass({ sessions: [draft, { ...draft, test: null }] })])).toEqual([]);
  });
});

describe("buildHardestQuestions", () => {
  const learners = ["a", "b", "c", "d"];

  it("ranks by post-test correct rate and strips the topic prefix", () => {
    const attempts = learners.flatMap((id, i) => [
      attempt(id, "PRE", 0, { q1: false, q2: i < 2 }),
      attempt(id, "POST", 0, { q1: i === 0, q2: i < 3 }),
    ]);
    const hardest = buildHardestQuestions([klass({ sessions: [session("Fractions", attempts)] })]);
    expect(hardest.map((q) => [q.prompt, q.postRate, q.preRate])).toEqual([
      ["What is 1/2 + 1/4?", 25, 0],
      ["Simplify 2/4.", 75, 50],
    ]);
  });

  it(`needs ${MIN_SAMPLE} post-test answers`, () => {
    const attempts = ["a", "b"].map((id) => attempt(id, "POST", 0, { q1: false }));
    expect(buildHardestQuestions([klass({ sessions: [session("Fractions", attempts)] })])).toEqual([]);
  });
});

describe("class trends", () => {
  const months = lastMonths(new Date("2026-12-15T04:00:00.000Z"), 2);
  const classes = [
    klass({
      code: "CLS-B",
      enrollments: [
        { enrolledAt: new Date("2026-11-03T00:00:00.000Z"), withdrawnAt: new Date("2026-12-01T00:00:00.000Z") },
        { enrolledAt: new Date("2026-12-03T00:00:00.000Z"), withdrawnAt: null },
      ],
    }),
    klass({ code: "CLS-A", maxStudents: 1, enrollments: [{ enrolledAt: new Date("2026-12-04T00:00:00.000Z"), withdrawnAt: null }] }),
    klass({ code: "CLS-C", status: "COMPLETED" }),
    klass({ code: "CLS-D", status: "CANCELLED" }),
  ];

  it("counts joins and withdrawals per month", () => {
    expect(buildEnrollmentTrend(classes, months).map((p) => [p.label, p.enrollments, p.withdrawals])).toEqual([
      ["Nov 2026", 1, 0],
      ["Dec 2026", 2, 1],
    ]);
  });

  it("lists class statuses in lifecycle order without empty ones", () => {
    expect(buildClassOutcomes(classes)).toEqual([
      { status: "SCHEDULED", count: 2 },
      { status: "COMPLETED", count: 1 },
      { status: "CANCELLED", count: 1 },
    ]);
  });

  it("fills running classes by active enrollments, fullest first", () => {
    expect(buildFillRates(classes).map((f) => [f.code, f.enrolled, f.capacity, f.rate])).toEqual([
      ["CLS-A", 1, 1, 100],
      ["CLS-B", 1, 4, 25],
    ]);
  });
});

describe("buildWorkload", () => {
  it("sums completed sessions and hours per school week", () => {
    const weeks = lastWeeks(new Date("2026-12-06T10:00:00.000Z"), 2); // weeks of Nov 23 and Nov 30
    const sessions = [
      session("Fractions", [], { scheduledAt: new Date("2026-11-30T01:00:00.000Z"), duration: 90 }),
      session("Fractions", [], { scheduledAt: new Date("2026-12-01T01:00:00.000Z"), duration: 45 }),
      session("Fractions", [], { scheduledAt: new Date("2026-12-02T01:00:00.000Z"), status: "CANCELLED" }),
      session("Fractions", [], { scheduledAt: new Date("2026-11-24T01:00:00.000Z"), duration: 60 }),
    ];
    expect(buildWorkload([klass({ sessions })], weeks)).toEqual([
      { key: "2026-11-23", label: "Nov 23", sessions: 1, hours: 1 },
      { key: "2026-11-30", label: "Nov 30", sessions: 2, hours: 2.3 },
    ]);
  });
});

describe("buildTopicEffectiveness order", () => {
  it("puts the largest gain first and topics without enough data last", () => {
    const paired = (topic: string, gain: number) =>
      session(topic, ["a", "b", "c"].flatMap((id) => [attempt(id, "PRE", 40), attempt(id, "POST", 40 + gain)]));
    const rows = buildTopicEffectiveness([
      klass({ sessions: [paired("Ratios", 10), session("Percent", [attempt("a", "PRE", 1), attempt("a", "POST", 9)]), paired("Fractions", 30)] }),
    ]);
    expect(rows.map((r) => r.topic)).toEqual(["Fractions", "Ratios", "Percent"]);
  });
});

describe("buildTutorSummary", () => {
  const [, december] = lastMonths(new Date("2026-12-15T04:00:00.000Z"), 2);
  const learners = ["a", "b", "c"];

  it("averages the gain over every paired learner and totals this month's completed sessions", () => {
    const sessions = [
      session("Fractions", learners.flatMap((id) => [attempt(id, "PRE", 40), attempt(id, "POST", 70)]), {
        scheduledAt: new Date("2026-12-02T02:00:00.000Z"),
        duration: 90,
      }),
      session("Ratios", [], { scheduledAt: new Date("2026-12-09T02:00:00.000Z"), duration: 45 }),
      session("Ratios", [], { scheduledAt: new Date("2026-12-10T02:00:00.000Z"), status: "CANCELLED" }),
      session("Ratios", [], { scheduledAt: new Date("2026-11-20T02:00:00.000Z") }), // last month
    ];
    expect(buildTutorSummary([klass({ sessions })], december)).toEqual({
      avgGain: 30,
      paired: 3,
      sessionsThisMonth: 2,
      hoursThisMonth: 2.3,
    });
  });

  it(`hides the gain under ${MIN_SAMPLE} paired learners`, () => {
    const sessions = [session("Fractions", [attempt("a", "PRE", 40), attempt("a", "POST", 70)])];
    expect(buildTutorSummary([klass({ sessions })], december)).toMatchObject({ avgGain: null, paired: 1 });
  });
});
