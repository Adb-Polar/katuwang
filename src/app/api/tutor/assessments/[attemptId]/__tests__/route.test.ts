import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const m = vi.hoisted(() => ({ session: vi.fn(), attemptFindUnique: vi.fn(), itemUpdate: vi.fn() }));

vi.mock("@/lib/serverSession", () => ({ getActiveServerSession: m.session }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    assessmentAttempt: { findUnique: m.attemptFindUnique },
    assessmentAttemptItem: { update: m.itemUpdate },
  },
}));

import { PATCH } from "../route";

const MIN = 60_000;
const params = { params: Promise.resolve({ attemptId: "at1" }) };
const patch = (body: unknown) =>
  PATCH(new NextRequest("http://localhost/api/tutor/assessments/at1", { method: "PATCH", body: JSON.stringify(body) }), params);

const attempt = (over: Record<string, unknown> = {}) => ({
  status: "IN_PROGRESS",
  startedAt: new Date(Date.now() - 5 * MIN),
  timeLimitMinutes: 15,
  tutorProfile: { userId: "U1" },
  items: [{ id: "it1", question: { options: [{ id: "o1" }, { id: "o2" }] } }],
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.session.mockResolvedValue({ user: { id: "U1", role: "STUDENT_TUTOR" } });
  m.attemptFindUnique.mockResolvedValue(attempt());
  m.itemUpdate.mockResolvedValue({});
});

describe("PATCH /api/tutor/assessments/[attemptId] (save one answer)", () => {
  it("401 for a non-tutor", async () => {
    m.session.mockResolvedValue({ user: { id: "U1", role: "STUDENT_LEARNER" } });
    expect((await patch({ questionId: "q1", optionId: "o1" })).status).toBe(401);
  });

  it("400 for a malformed body", async () => {
    expect((await patch({ optionId: "o1" })).status).toBe(400);
  });

  it("404 for another tutor's attempt", async () => {
    m.attemptFindUnique.mockResolvedValue(attempt({ tutorProfile: { userId: "U2" } }));
    expect((await patch({ questionId: "q1", optionId: "o1" })).status).toBe(404);
  });

  it("saves the chosen option while time remains", async () => {
    const res = await patch({ questionId: "q1", optionId: "o2" });
    expect(res.status).toBe(200);
    expect(m.itemUpdate).toHaveBeenCalledWith({ where: { id: "it1" }, data: { selectedOptionId: "o2" } });
  });

  it("409 once the time limit (plus grace) has passed", async () => {
    m.attemptFindUnique.mockResolvedValue(attempt({ startedAt: new Date(Date.now() - 16 * MIN) }));
    expect((await patch({ questionId: "q1", optionId: "o1" })).status).toBe(409);
    expect(m.itemUpdate).not.toHaveBeenCalled();
  });

  it("409 when the attempt is already submitted", async () => {
    m.attemptFindUnique.mockResolvedValue(attempt({ status: "PASSED" }));
    expect((await patch({ questionId: "q1", optionId: "o1" })).status).toBe(409);
  });

  it("400 for a question outside the attempt or an option from another question", async () => {
    m.attemptFindUnique.mockResolvedValue(attempt({ items: [] }));
    expect((await patch({ questionId: "qX", optionId: "o1" })).status).toBe(400);
    m.attemptFindUnique.mockResolvedValue(attempt());
    expect((await patch({ questionId: "q1", optionId: "oX" })).status).toBe(400);
  });

  it("500 when the database fails", async () => {
    m.itemUpdate.mockRejectedValue(new Error("db down"));
    expect((await patch({ questionId: "q1", optionId: "o1" })).status).toBe(500);
  });
});
