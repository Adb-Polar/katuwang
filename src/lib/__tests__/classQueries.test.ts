import { describe, it, expect } from "vitest";
import { Prisma } from "@prisma/client";
import { hasClassStarted, browseClassesWhere, browsableOrEnrolledWhere, myClassesWhere, toLearnerClassDTO } from "@/lib/classQueries";

// Minimal row shaped like `learnerClassInclude`'s payload.
function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "c1",
    subject: "MATH",
    status: "SCHEDULED",
    published: true,
    suspendedReason: null,
    suspendedUntil: null,
    createdAt: new Date("2026-08-01"),
    topics: [{ topic: "Fractions & Decimals" }, { topic: "Algebra Basics" }],
    sessions: [],
    _count: { enrollments: 2 },
    enrollments: [],
    tutorProfile: {
      id: "tp1",
      user: {
        id: "u1",
        anonymousId: "TUT-0007",
        firstName: "Maria",
        lastName: "Santos",
        section: "Rizal",
      },
      topicCertifications: [{ subject: "MATH", topic: "Fractions & Decimals" }],
    },
    ...overrides,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any;
}

describe("toLearnerClassDTO", () => {
  it("exposes only the anonymised tutor ID by default (double-blind)", () => {
    const dto = toLearnerClassDTO(makeRow());
    expect(dto.tutor).toEqual({ id: "u1", anonymousId: "TUT-0007" });
    expect(dto.topics).toEqual(["Fractions & Decimals", "Algebra Basics"]);
    expect(dto.verifiedTopics).toEqual(["Fractions & Decimals"]);
  });

  it("includes the real name + section when showRealNames is true", () => {
    const dto = toLearnerClassDTO(makeRow(), true);
    expect(dto.tutor).toEqual({
      id: "u1",
      anonymousId: "TUT-0007",
      name: "Maria Santos",
      section: "Rizal",
    });
  });

  it("carries the moderation scalars straight through", () => {
    const until = new Date("2026-09-15");
    const dto = toLearnerClassDTO(makeRow({ status: "SUSPENDED", suspendedReason: "Policy review", suspendedUntil: until }));
    expect(dto.status).toBe("SUSPENDED");
    expect(dto.suspendedReason).toBe("Policy review");
    expect(dto.suspendedUntil).toBe(until);
  });
});

describe("any-grade discovery", () => {
  it("adds no implicit grade restriction", async () => {
    const { gradeEligibilityWhere, browseClassesWhere, browsableOrEnrolledWhere } = await import("@/lib/classQueries");
    expect(gradeEligibilityWhere("GRADE_12")).toEqual({});
    const browse = browseClassesWhere("u1", "GRADE_12");
    expect(browse.enrollments).toEqual({ none: { learnerId: "u1", withdrawnAt: null } });
    expect(browse.tutorProfile).toEqual({ user: { status: "ACTIVE" } });
    expect(browse.gradeLevel).toBeUndefined();
    const where = browsableOrEnrolledWhere("u1", "GRADE_12");
    const scheduled = where.OR?.[0] as Prisma.TutorClassWhereInput;
    expect(scheduled.status).toBe("SCHEDULED");
    expect(scheduled.tutorProfile).toEqual({ user: { status: "ACTIVE" } });
    expect(scheduled.gradeLevel).toBeUndefined();
    expect(where.OR?.[1]).toEqual({ enrollments: { some: { learnerId: "u1", withdrawnAt: null } } });
  });
});

describe("class enrollment cutoff", () => {
  const now = new Date("2026-11-06T08:00:00Z").getTime();

  it("closes at the first session start even if later sessions are still upcoming", () => {
    expect(hasClassStarted([{ scheduledAt: new Date(now + 1) }], now)).toBe(false);
    expect(hasClassStarted([
      { scheduledAt: new Date(now + 86_400_000) },
      { scheduledAt: new Date(now) },
    ], now)).toBe(true);
    expect(hasClassStarted([{ scheduledAt: new Date(now - 1).toISOString() }], now)).toBe(true);
  });

  it("applies the same session cutoff to browse and matching while preserving enrolled access", () => {
    const cutoff = {
      some: { status: "SCHEDULED", scheduledAt: { gt: expect.any(Date) } },
      none: { scheduledAt: { lte: expect.any(Date) } },
    };
    expect(browseClassesWhere("l1")).toEqual({
      status: "SCHEDULED", published: true, sessions: cutoff,
      enrollments: { none: { learnerId: "l1", withdrawnAt: null } },
      tutorProfile: { user: { status: "ACTIVE" } },
    });
    expect(browsableOrEnrolledWhere("l1")).toEqual({ OR: [
      { status: "SCHEDULED", published: true, sessions: cutoff, tutorProfile: { user: { status: "ACTIVE" } } },
      { enrollments: { some: { learnerId: "l1", withdrawnAt: null } } },
    ] });
    expect(myClassesWhere("l1")).toEqual({ enrollments: { some: { learnerId: "l1", withdrawnAt: null } } });
  });
});
