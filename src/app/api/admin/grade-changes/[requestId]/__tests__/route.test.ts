import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const m = vi.hoisted(() => ({
  session: vi.fn(),
  findUnique: vi.fn(),
  claim: vi.fn(),
  readBack: vi.fn(),
  userUpdate: vi.fn(),
  auditCreate: vi.fn(),
  notificationCreate: vi.fn(),
}));

vi.mock("@/lib/serverSession", () => ({ getActiveServerSession: m.session }));
vi.mock("@/lib/prisma", () => {
  const tx = {
    gradeLevelChangeRequest: { updateMany: m.claim, findUniqueOrThrow: m.readBack },
    user: { update: m.userUpdate },
    auditLog: { create: m.auditCreate },
    notification: { create: m.notificationCreate },
  };
  return {
    prisma: {
      gradeLevelChangeRequest: { findUnique: m.findUnique },
      $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
    },
  };
});

import { PATCH } from "../route";

const params = { params: Promise.resolve({ requestId: "g1" }) };
const patch = (body: unknown) =>
  PATCH(new NextRequest("http://localhost/api/admin/grade-changes/g1", { method: "PATCH", body: JSON.stringify(body) }), params);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.session.mockResolvedValue({ user: { id: "A1", role: "ADMIN" } });
  m.findUnique.mockResolvedValue({ id: "g1", userId: "L1", toGrade: "GRADE_9", status: "PENDING", user: { role: "STUDENT_LEARNER" } });
  m.claim.mockResolvedValue({ count: 1 });
  m.readBack.mockResolvedValue({ id: "g1", status: "APPROVED" });
});

describe("PATCH /api/admin/grade-changes/[requestId]", () => {
  it("401 signed out, 403 for a student", async () => {
    m.session.mockResolvedValue(null);
    expect((await patch({ decision: "APPROVE" })).status).toBe(401);
    m.session.mockResolvedValue({ user: { id: "L1", role: "STUDENT_LEARNER" } });
    expect((await patch({ decision: "APPROVE" })).status).toBe(403);
  });

  it("400 for an unknown decision", async () => {
    expect((await patch({ decision: "MAYBE" })).status).toBe(400);
  });

  it("404 for an unknown request", async () => {
    m.findUnique.mockResolvedValue(null);
    expect((await patch({ decision: "APPROVE" })).status).toBe(404);
  });

  it("409 when the request is no longer pending", async () => {
    m.findUnique.mockResolvedValue({ id: "g1", userId: "L1", toGrade: "GRADE_9", status: "CANCELLED", user: { role: "STUDENT_LEARNER" } });
    expect((await patch({ decision: "APPROVE" })).status).toBe(409);
  });

  it("409 and no grade change when another admin decided it first", async () => {
    m.claim.mockResolvedValue({ count: 0 });
    expect((await patch({ decision: "APPROVE" })).status).toBe(409);
    expect(m.userUpdate).not.toHaveBeenCalled();
  });

  it("approving applies the new grade, writes the audit log and notifies the student", async () => {
    const res = await patch({ decision: "APPROVE" });
    expect(res.status).toBe(200);
    expect(m.claim).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "g1", status: "PENDING" }, data: expect.objectContaining({ status: "APPROVED", reviewedById: "A1" }) })
    );
    expect(m.userUpdate).toHaveBeenCalledWith({ where: { id: "L1" }, data: { gradeLevel: "GRADE_9" } });
    expect(m.auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "GRADE_CHANGE_APPROVED", targetType: "GRADE_CHANGE_REQUEST", targetId: "g1" }),
    });
    expect(m.notificationCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: "L1", type: "GRADE_CHANGE_APPROVED", link: "/learner/profile/edit" }),
    });
  });

  it("rejecting keeps the grade and passes the note on", async () => {
    m.findUnique.mockResolvedValue({ id: "g1", userId: "T1", toGrade: "GRADE_12", status: "PENDING", user: { role: "STUDENT_TUTOR" } });
    const res = await patch({ decision: "REJECT", note: "School records say Grade 11." });
    expect(res.status).toBe(200);
    expect(m.userUpdate).not.toHaveBeenCalled();
    expect(m.claim.mock.calls[0][0].data).toMatchObject({ status: "REJECTED", reviewNote: "School records say Grade 11." });
    const notice = m.notificationCreate.mock.calls[0][0].data;
    expect(notice).toMatchObject({ userId: "T1", type: "GRADE_CHANGE_REJECTED", link: "/tutor/profile/edit" });
    expect(notice.message).toContain("School records say Grade 11.");
  });

  it("500 when the database fails", async () => {
    m.claim.mockRejectedValue(new Error("db down"));
    expect((await patch({ decision: "APPROVE" })).status).toBe(500);
  });
});
