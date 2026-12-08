import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const m = vi.hoisted(() => ({
  session: vi.fn(),
  userFindUnique: vi.fn(),
  requestFindFirst: vi.fn(),
  requestCreate: vi.fn(),
  requestUpdateMany: vi.fn(),
  adminFindMany: vi.fn(),
  notificationCreateMany: vi.fn(),
  queryRaw: vi.fn(),
}));

vi.mock("@/lib/serverSession", () => ({ getActiveServerSession: m.session }));
vi.mock("@/lib/prisma", () => {
  const tx = {
    $queryRaw: m.queryRaw,
    user: { findUnique: m.userFindUnique, findMany: m.adminFindMany },
    gradeLevelChangeRequest: { findFirst: m.requestFindFirst, create: m.requestCreate },
    notification: { createMany: m.notificationCreateMany },
  };
  return {
    prisma: {
      user: { findUnique: m.userFindUnique },
      gradeLevelChangeRequest: { findFirst: m.requestFindFirst, updateMany: m.requestUpdateMany },
      $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
    },
  };
});

import { GET, POST, DELETE } from "../route";

const post = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/user/grade-change", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.session.mockResolvedValue({ user: { id: "L1", role: "STUDENT_LEARNER" } });
  m.userFindUnique.mockResolvedValue({ gradeLevel: "GRADE_8", anonymousId: "STU-0004" });
  m.requestFindFirst.mockResolvedValue(null);
  m.requestCreate.mockResolvedValue({ id: "g1", fromGrade: "GRADE_8", toGrade: "GRADE_9", status: "PENDING" });
  m.adminFindMany.mockResolvedValue([{ id: "admin1" }, { id: "super1" }]);
});

describe("POST /api/user/grade-change", () => {
  it("401 for an admin or a signed-out visitor", async () => {
    m.session.mockResolvedValue({ user: { id: "A1", role: "ADMIN" } });
    expect((await post({ toGrade: "GRADE_9" })).status).toBe(401);
    m.session.mockResolvedValue(null);
    expect((await post({ toGrade: "GRADE_9" })).status).toBe(401);
  });

  it("400 for an invalid grade", async () => {
    expect((await post({ toGrade: "GRADE_13" })).status).toBe(400);
  });

  it("400 when asking for the grade the student already has", async () => {
    expect((await post({ toGrade: "GRADE_8" })).status).toBe(400);
    expect(m.requestCreate).not.toHaveBeenCalled();
  });

  it("409 when a request is already pending", async () => {
    m.requestFindFirst.mockResolvedValue({ id: "g0" });
    expect((await post({ toGrade: "GRADE_9" })).status).toBe(409);
    expect(m.requestCreate).not.toHaveBeenCalled();
  });

  it("201 records the current grade, does not change the user, and notifies every admin", async () => {
    const res = await post({ toGrade: "GRADE_9", reason: "Promoted this school year" });
    expect(res.status).toBe(201);
    expect(m.requestCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: { userId: "L1", fromGrade: "GRADE_8", toGrade: "GRADE_9", reason: "Promoted this school year" } })
    );
    expect(m.adminFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { role: { in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" } })
    );
    const rows = m.notificationCreateMany.mock.calls[0][0].data;
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ type: "GRADE_CHANGE_REQUEST_NEW", link: "/admin/grade-changes?id=g1" });
  });

  it("tutors can ask too", async () => {
    m.session.mockResolvedValue({ user: { id: "T1", role: "STUDENT_TUTOR" } });
    expect((await post({ toGrade: "GRADE_9" })).status).toBe(201);
  });

  it("500 when the database fails", async () => {
    m.requestCreate.mockRejectedValue(new Error("db down"));
    expect((await post({ toGrade: "GRADE_9" })).status).toBe(500);
  });
});

describe("GET /api/user/grade-change", () => {
  it("returns the grade, the pending request and the last decision", async () => {
    m.requestFindFirst.mockResolvedValueOnce({ id: "g2", status: "PENDING" }).mockResolvedValueOnce({ id: "g1", status: "REJECTED" });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ gradeLevel: "GRADE_8", pending: { id: "g2" }, lastDecision: { id: "g1" } });
  });

  it("401 when signed out", async () => {
    m.session.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
  });
});

describe("DELETE /api/user/grade-change", () => {
  it("cancels only the student's own pending request", async () => {
    m.requestUpdateMany.mockResolvedValue({ count: 1 });
    expect((await DELETE()).status).toBe(200);
    expect(m.requestUpdateMany).toHaveBeenCalledWith({ where: { userId: "L1", status: "PENDING" }, data: { status: "CANCELLED" } });
  });

  it("404 when nothing is pending", async () => {
    m.requestUpdateMany.mockResolvedValue({ count: 0 });
    expect((await DELETE()).status).toBe(404);
  });
});
