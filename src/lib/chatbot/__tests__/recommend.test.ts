import { prisma } from "@/lib/prisma";
import { invalidateSubjectCache } from "@/lib/subjects";
import { catalogFixture, verifiedCatalogFixture } from "@/test/catalogFixture";
import { describe, it, expect, vi, beforeEach } from "vitest";

const { findManyMock, settingMock } = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  settingMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { subject: { findMany: vi.fn(async () => (await import("@/test/catalogFixture")).catalogFixture()) }, tutorClass: { findMany: findManyMock }, classSession: { findMany: vi.fn(async () => []) } } }));
vi.mock("@/lib/settings", () => ({ getSetting: settingMock }));

import { extractCriteria, recommendClasses } from "@/lib/chatbot/recommend";
import type { ChatContext } from "@/lib/chatbot/types";

const learner: ChatContext = { role: "STUDENT_LEARNER", userId: "L1", gradeLevel: "GRADE_9" };

// Row shaped like learnerClassInclude's payload.
function classRow(over: Record<string, unknown> = {}) {
  return {
    id: "c1",
    code: "C-0001",
    subject: "MATH",
    gradeLevel: "GRADE_9",
    status: "SCHEDULED",
    published: true,
    maxStudents: 3,
    createdAt: new Date("2026-08-01"),
    suspendedReason: null,
    suspendedUntil: null,
    topics: [{ topic: "Algebraic Expressions" }],
    sessions: [
      { scheduledAt: new Date(Date.now() + 3 * 864e5), duration: 60, status: "SCHEDULED" },
    ],
    _count: { enrollments: 0 },
    enrollments: [],
    tutorProfile: {
      id: "tp1",
      user: { id: "u1", anonymousId: "TUT-0001", firstName: "A", lastName: "B", section: "X" },
      topicCertifications: [{ subject: "MATH", topic: "Algebraic Expressions" }],
    },
    ...over,
  };
}

describe("extractCriteria", () => {
  beforeEach(() => invalidateSubjectCache());
  it("recognizes DB-added subjects/topics and never resurrects absent static subjects", async () => {
    const row = catalogFixture()[0];
    vi.mocked(prisma.subject.findMany).mockResolvedValueOnce([{ ...row, slug: "ASTRONOMY_LAB", name: "Astronomy Lab", topics: [{ ...row.topics[0], name: "Orbital Dynamics" }] }] as never);
    const criteria = await extractCriteria("recommend an astronomy lab class on orbital dynamics");
    expect(criteria).toEqual({ subject: "ASTRONOMY_LAB", topics: ["Orbital Dynamics"] });
    expect((await extractCriteria("recommend math")).subject).toBeNull();
  });

  it("detects the subject from keywords", async () => {
    expect((await extractCriteria("recommend a math class")).subject).toBe("MATH");
    expect((await extractCriteria("I need help with biology")).subject).toBe("SCIENCE");
    expect((await extractCriteria("hello there")).subject).toBeNull();
  });

  it("detects a named topic within the subject", async () => {
    const c = await extractCriteria("help me with algebraic expressions");
    expect(c.subject).toBe("MATH");
    expect(c.topics).toContain("Algebraic Expressions & Factoring");
  });
});

describe("extractCriteria — current 47-subject catalog", () => {
  beforeEach(() => {
    invalidateSubjectCache();
    vi.mocked(prisma.subject.findMany).mockResolvedValue(verifiedCatalogFixture() as never);
  });

  it("sends a Grade 12 learner asking about chemistry to Chemistry 3", async () => {
    expect((await extractCriteria("i need help in chemistry", "GRADE_12")).subject).toBe("SSHS_CHEMISTRY_3");
  });

  it("sends a Grade 11 learner to Chemistry 1 and a Grade 9 learner to Science", async () => {
    expect((await extractCriteria("i need help in chemistry", "GRADE_11")).subject).toBe("SSHS_CHEMISTRY_1");
    expect((await extractCriteria("i need help in chemistry", "GRADE_9")).subject).toBe("SCIENCE");
  });

  it("picks up a named topic", async () => {
    const c = await extractCriteria("help me with chemical equilibrium", "GRADE_12");
    expect(c.subject).toBe("SSHS_CHEMISTRY_3");
    expect(c.topics).toContain("Chemical Equilibrium");
  });

  it("matches whole words only", async () => {
    // "ict" (a TLE alias) must not match inside "predict".
    expect((await extractCriteria("can you predict my grade", "GRADE_8")).subject).toBeNull();
  });

  it("only keys aliases by slugs that exist in the catalog", async () => {
    const { SUBJECT_ALIAS_SLUGS } = await import("@/lib/chatbot/recommend");
    const slugs = new Set(verifiedCatalogFixture().map((s) => s.slug));
    expect(SUBJECT_ALIAS_SLUGS.filter((slug) => !slugs.has(slug))).toEqual([]);
  });
});

describe("recommendClasses", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    settingMock.mockResolvedValue(false);
  });

  it("ranks matching classes when a topic is named", async () => {
    findManyMock.mockResolvedValue([classRow()]);
    const res = await recommendClasses(learner, { subject: "MATH", topics: ["Algebraic Expressions"] });
    expect(res.cards).toHaveLength(1);
    expect(res.cards[0].href).toBe("/learner/classes/c1");
    expect(res.fallbackToRequest).toBe(false);
  });

  it("falls back to open classes when no topic is named", async () => {
    findManyMock.mockResolvedValue([classRow()]);
    const res = await recommendClasses(learner, { subject: "MATH", topics: [] });
    expect(res.cards).toHaveLength(1);
    expect(res.cards[0].score).toBe(0);
  });

  it("flags fallbackToRequest when nothing is available", async () => {
    findManyMock.mockResolvedValue([]);
    const res = await recommendClasses(learner, { subject: "MATH", topics: ["Algebraic Expressions"] });
    expect(res.cards).toHaveLength(0);
    expect(res.fallbackToRequest).toBe(true);
  });

  it("returns nothing when no subject could be extracted", async () => {
    const res = await recommendClasses(learner, { subject: null, topics: [] });
    expect(res.fallbackToRequest).toBe(true);
    expect(findManyMock).not.toHaveBeenCalled();
  });
});
