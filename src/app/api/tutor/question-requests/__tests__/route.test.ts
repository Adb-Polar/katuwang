import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const m = vi.hoisted(() => ({
  session: vi.fn(),
  tutorProfileFindUnique: vi.fn(),
  questionRequestFindUnique: vi.fn(),
  questionRequestUpsert: vi.fn(),
  userFindMany: vi.fn(),
  notificationCreateMany: vi.fn(),
  topicExists: vi.fn(),
}));

vi.mock("@/lib/serverSession", () => ({ getActiveServerSession: m.session }));
vi.mock("@/lib/subjects", () => ({ topicExists: m.topicExists }));
vi.mock("@/lib/prisma", () => {
  const tx = {
    questionRequest: { upsert: m.questionRequestUpsert },
    user: { findMany: m.userFindMany },
    notification: { createMany: m.notificationCreateMany },
  };
  return {
    prisma: {
      tutorProfile: { findUnique: m.tutorProfileFindUnique },
      questionRequest: { findUnique: m.questionRequestFindUnique },
      $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
    },
  };
});

import { POST } from "../route";

const post = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/tutor/question-requests", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.session.mockResolvedValue({ user: { id: "u1", role: "STUDENT_TUTOR" } });
  m.tutorProfileFindUnique.mockResolvedValue({ id: "tp1", user: { anonymousId: "TUT-0004" } });
  m.topicExists.mockResolvedValue(true);
  m.questionRequestFindUnique.mockResolvedValue(null);
  m.questionRequestUpsert.mockResolvedValue({ id: "qr1", status: "OPEN" });
  m.userFindMany.mockResolvedValue([{ id: "admin1" }, { id: "super1" }]);
});

describe("POST /api/tutor/question-requests", () => {
  it("401 for a non-tutor", async () => {
    m.session.mockResolvedValue({ user: { id: "x", role: "STUDENT_LEARNER" } });
    expect((await post({ subject: "MATH", topic: "Fractions" })).status).toBe(401);
  });

  it("201 notifies admins and super admins with a link to the new request", async () => {
    const res = await post({ subject: "MATH", topic: "Fractions" });
    expect(res.status).toBe(201);
    expect(m.userFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { role: { in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" } })
    );
    const rows = m.notificationCreateMany.mock.calls[0][0].data;
    expect(rows.map((r: { userId: string }) => r.userId)).toEqual(["admin1", "super1"]);
    expect(rows[0]).toMatchObject({ type: "QUESTION_REQUEST_NEW", link: "/admin/assessment/requests?id=qr1" });
  });

  it("200 without notifying when the topic already has an open request", async () => {
    m.questionRequestFindUnique.mockResolvedValue({ status: "OPEN" });
    const res = await post({ subject: "MATH", topic: "Fractions" });
    expect(res.status).toBe(200);
    expect(m.notificationCreateMany).not.toHaveBeenCalled();
  });

  it("400 for a topic outside the catalog", async () => {
    m.topicExists.mockResolvedValue(false);
    expect((await post({ subject: "MATH", topic: "Nope" })).status).toBe(400);
  });

  it("500 when the database fails", async () => {
    m.questionRequestUpsert.mockRejectedValue(new Error("db down"));
    expect((await post({ subject: "MATH", topic: "Fractions" })).status).toBe(500);
  });
});
