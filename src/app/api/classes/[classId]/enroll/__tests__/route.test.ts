import { getProfilePictureRequirement } from "@/lib/settings";
vi.mock("@/lib/settings", () => ({ getProfilePictureRequirement: vi.fn().mockResolvedValue("OPTIONAL") }));
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const {
  getServerSessionMock,
  tutorClassFindUnique,
  tutorClassUpdateMany,
  enrollmentFindUnique,
  enrollmentCreate,
  enrollmentDelete,
  enrollmentUpdate,
  topicRequestUpdateMany,
  topicRequestFindMany,
  notificationCreate,
  userFindUnique,
  classSessionFindMany,
} = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  tutorClassFindUnique: vi.fn(),
  tutorClassUpdateMany: vi.fn(),
  enrollmentFindUnique: vi.fn(),
  enrollmentCreate: vi.fn(),
  enrollmentDelete: vi.fn(),
  enrollmentUpdate: vi.fn().mockResolvedValue({ id: "e1" }),
  topicRequestUpdateMany: vi.fn(),
  topicRequestFindMany: vi.fn(),
  notificationCreate: vi.fn(),
  userFindUnique: vi.fn(),
  classSessionFindMany: vi.fn(),
}));

vi.mock("@/lib/serverSession", () => ({ getActiveServerSession: getServerSessionMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: userFindUnique,
    },
    tutorClass: {
      findUnique: tutorClassFindUnique,
      updateMany: tutorClassUpdateMany,
    },
    classEnrollment: {
      findUnique: enrollmentFindUnique,
      create: enrollmentCreate,
      delete: enrollmentDelete,
      update: enrollmentUpdate,
    },
    topicRequest: {
      updateMany: topicRequestUpdateMany,
      findMany: topicRequestFindMany,
    },
    notification: {
      create: notificationCreate,
    },
    $transaction: (fn: (tx: unknown) => unknown) =>
      fn({
        $queryRaw: vi.fn().mockResolvedValue([{ id: "c1" }]),
        tutorClass: { findUnique: tutorClassFindUnique },
        user: { findUnique: userFindUnique },
        classSession: { findMany: classSessionFindMany },
        classEnrollment: { findUnique: enrollmentFindUnique, create: enrollmentCreate, update: enrollmentUpdate, delete: enrollmentDelete },
        topicRequest: { updateMany: topicRequestUpdateMany, findMany: topicRequestFindMany },
        notification: { create: notificationCreate },
      }),
  },
}));

vi.mock("@/lib/updateTopicRequest", () => ({ updateTopicRequest: (_tx: unknown, id: string, data: Record<string, unknown>) => topicRequestUpdateMany({ where: { id }, data }) }));

import { POST, DELETE } from "@/app/api/classes/[classId]/enroll/route";
import { formatDateTime } from "@/lib/datetime";

function makeRequest(method: string) {
  return new NextRequest("http://localhost/api/classes/c1/enroll", { method });
}

function makeParams(classId = "c1") {
  return { params: Promise.resolve({ classId }) };
}

const futureClass = {
  id: "c1",
  code: "C-0001",
  subject: "MATH",
  status: "SCHEDULED",
  published: true,
  gradeLevel: "GRADE_9",
  sessions: [
    { id: "s1", status: "SCHEDULED", scheduledAt: new Date(Date.now() + 60 * 60 * 1000), duration: 60 },
  ],
  maxStudents: 2,
  _count: { enrollments: 0 },
  tutorProfile: { userId: "tutorU1", user: { gradeLevel: "GRADE_10" } },
};

const learner = { user: { id: "l1", role: "STUDENT_LEARNER", anonymousId: "STU-0001", gradeLevel: "GRADE_9" } };

describe("POST /api/classes/[classId]/enroll", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getProfilePictureRequirement).mockResolvedValue("OPTIONAL");
    topicRequestFindMany.mockResolvedValue([{ id: "r1" }]);
    tutorClassUpdateMany.mockResolvedValue({ count: 0 });
    topicRequestUpdateMany.mockResolvedValue({ count: 0 });
    userFindUnique.mockResolvedValue({ gradeLevel: "GRADE_9" });
    classSessionFindMany.mockResolvedValue([]);
  });

  it("blocks enrollment without an avatar only when learner pictures are required", async () => {
    getServerSessionMock.mockResolvedValue(learner);
    tutorClassFindUnique.mockResolvedValue(futureClass);
    vi.mocked(getProfilePictureRequirement).mockResolvedValue("ALL_USERS");
    const response = await POST(makeRequest("POST"), makeParams());
    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain("enroll in a class");
    expect(enrollmentCreate).not.toHaveBeenCalled();
    expect(notificationCreate).not.toHaveBeenCalled();
  });

  it("returns 401 when unauthenticated or wrong role", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(401);
    expect(tutorClassFindUnique).not.toHaveBeenCalled();
  });

  it("returns 404 when the class does not exist", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue(null);

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(404);
  });

  it.each(["SUSPENDED", "BANNED"])("returns 403 when the tutor's account is %s", async (status) => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue({
      ...futureClass,
      tutorProfile: { userId: "tutorU1", user: { gradeLevel: "GRADE_10", status } },
    });

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(403);
    expect((await res.json()).error).toMatch(/not available for enrollment/i);
  });

  it("returns 400 when the class is not scheduled", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue({ ...futureClass, status: "CANCELLED" });

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/no longer accepting enrollments/i);
  });

  it("returns 400 when the class is unpublished", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue({ ...futureClass, published: false });

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/no longer accepting enrollments/i);
  });

  it("returns 400 when the class has no upcoming sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue({
      ...futureClass,
      sessions: [
        { id: "s1", status: "SCHEDULED", scheduledAt: new Date(Date.now() - 60 * 60 * 1000), duration: 60 },
      ],
    });

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/no upcoming sessions/i);
  });

  it.each(["SCHEDULED", "COMPLETED", "CANCELLED"])(
    "rejects a started %s session even when later sessions remain",
    async (status) => {
      getServerSessionMock.mockResolvedValue(learner);
      tutorClassFindUnique.mockResolvedValue({
        ...futureClass,
        sessions: [
          ...futureClass.sessions,
          { id: "past", status, scheduledAt: new Date(Date.now() - 60_000), duration: 60 },
        ],
      });

      const res = await POST(makeRequest("POST"), makeParams());
      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatch(/already started/i);
      expect(enrollmentCreate).not.toHaveBeenCalled();
      expect(notificationCreate).not.toHaveBeenCalled();
    }
  );

  it("returns 409 when the class is full", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue({
      ...futureClass,
      _count: { enrollments: 2 },
    });

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error).toMatch(/already full/i);
  });

  it("returns 409 when already enrolled", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue(futureClass);
    enrollmentFindUnique.mockResolvedValue({ id: "e1" });

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error).toMatch(/already enrolled/i);
    expect(enrollmentCreate).not.toHaveBeenCalled();
  });

  it("lazily reinstates expired class suspensions before checking eligibility", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue(futureClass);
    enrollmentFindUnique.mockResolvedValue(null);
    enrollmentCreate.mockResolvedValue({ id: "e1", classId: "c1", learnerId: "l1" });

    await POST(makeRequest("POST"), makeParams());
    expect(tutorClassUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "SUSPENDED" }),
        data: { status: "SCHEDULED", suspendedReason: null, suspendedUntil: null },
      })
    );
  });

  it.each(["GRADE_7", "GRADE_12", null])("allows a Grade 9 learner to enroll in a %s class", async (gradeLevel) => {
    getServerSessionMock.mockResolvedValue({ user: { ...learner.user, gradeLevel: "GRADE_9" } });
    tutorClassFindUnique.mockResolvedValue({ ...futureClass, gradeLevel });
    enrollmentFindUnique.mockResolvedValue(null);
    enrollmentCreate.mockResolvedValue({ id: "e1", classId: "c1", learnerId: "l1" });
    notificationCreate.mockResolvedValue({ id: "n1" });

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(201);
  });

  it("returns 201 on successful enrollment and notifies the tutor", async () => {
    getServerSessionMock.mockResolvedValue(learner);
    tutorClassFindUnique.mockResolvedValue(futureClass);
    enrollmentFindUnique.mockResolvedValue(null);
    enrollmentCreate.mockResolvedValue({ id: "e1", classId: "c1", learnerId: "l1" });

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(201);
    expect(enrollmentCreate).toHaveBeenCalledWith({
      data: { classId: "c1", learnerId: "l1" },
    });
    expect(topicRequestUpdateMany).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: { status: "ENROLLED" },
    });
    expect(notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userId: "tutorU1", type: "CLASS_ENROLLMENT_NEW" }) })
    );
  });

  it("rejects enrollment when an existing class has the same session schedule", async () => {
    getServerSessionMock.mockResolvedValue(learner);
    tutorClassFindUnique.mockResolvedValue(futureClass);
    enrollmentFindUnique.mockResolvedValue(null);
    classSessionFindMany.mockResolvedValue(
      futureClass.sessions.map((s) => ({ ...s, class: { code: "C-0007", subject: "SCIENCE" } }))
    );
    enrollmentCreate.mockResolvedValue({ id: "unexpected-enrollment" });
    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(409);
    const { error } = await res.json();
    expect(error).toMatch(/schedule conflict/i);
    // The learner is told which enrolled class clashes, and when.
    expect(error).toContain("C-0007");
    expect(error).toContain(formatDateTime(futureClass.sessions[0].scheduledAt));
    expect(enrollmentCreate).not.toHaveBeenCalled();
    expect(notificationCreate).not.toHaveBeenCalled();
    expect(topicRequestUpdateMany).not.toHaveBeenCalled();
  });

  it("reactivates the retained row instead of creating a new enrollment", async () => {
    getServerSessionMock.mockResolvedValue(learner);
    tutorClassFindUnique.mockResolvedValue(futureClass);
    enrollmentFindUnique.mockResolvedValue({ id: "e1", withdrawnAt: new Date() });
    const response = await POST(makeRequest("POST"), makeParams());
    expect(response.status).toBe(201);
    expect(enrollmentUpdate).toHaveBeenCalledWith({ where: { id: "e1" }, data: { withdrawnAt: null } });
    expect(enrollmentCreate).not.toHaveBeenCalled();
  });

  it("allows enrollment when tutor grade level is lower than student grade level", async () => {
    getServerSessionMock.mockResolvedValue(learner); // student is GRADE_9
    tutorClassFindUnique.mockResolvedValue({
      ...futureClass,
      tutorProfile: { userId: "tutorU1", user: { gradeLevel: "GRADE_8" } },
    });

    enrollmentFindUnique.mockResolvedValue(null);
    enrollmentCreate.mockResolvedValue({ id: "e1", classId: "c1", learnerId: "l1" });
    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(201);
    expect(enrollmentCreate).toHaveBeenCalled();
  });

  it("allows enrollment when class target grade level is lower than student grade level", async () => {
    getServerSessionMock.mockResolvedValue(learner); // student is GRADE_9
    tutorClassFindUnique.mockResolvedValue({
      ...futureClass,
      gradeLevel: "GRADE_8", // target grade is 8, lower than student's 9
      tutorProfile: { userId: "tutorU1", user: { gradeLevel: "GRADE_10" } },
    });

    enrollmentFindUnique.mockResolvedValue(null);
    enrollmentCreate.mockResolvedValue({ id: "e1", classId: "c1", learnerId: "l1" });
    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(201);
    expect(enrollmentCreate).toHaveBeenCalled();
  });

  it("allows enrollment when class target grade level is null (open) and tutor grade >= student grade", async () => {
    getServerSessionMock.mockResolvedValue(learner); // student is GRADE_9
    tutorClassFindUnique.mockResolvedValue({
      ...futureClass,
      gradeLevel: null,
      tutorProfile: { userId: "tutorU1", user: { gradeLevel: "GRADE_10" } },
    });
    enrollmentFindUnique.mockResolvedValue(null);
    enrollmentCreate.mockResolvedValue({ id: "e1", classId: "c1", learnerId: "l1" });

    const res = await POST(makeRequest("POST"), makeParams());
    expect(res.status).toBe(201);
    expect(enrollmentCreate).toHaveBeenCalled();
  });
});

describe("DELETE /api/classes/[classId]/enroll", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getProfilePictureRequirement).mockResolvedValue("OPTIONAL");
  });

  it("returns 401 when unauthenticated or wrong role", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const res = await DELETE(makeRequest("DELETE"), makeParams());
    expect(res.status).toBe(401);
    expect(tutorClassFindUnique).not.toHaveBeenCalled();
  });

  it("returns 404 when the class does not exist", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue(null);

    const res = await DELETE(makeRequest("DELETE"), makeParams());
    expect(res.status).toBe(404);
  });

  it("returns 404 when not enrolled", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue(futureClass);
    enrollmentFindUnique.mockResolvedValue(null);

    const res = await DELETE(makeRequest("DELETE"), makeParams());
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error).toMatch(/not enrolled/i);
  });

  it("returns 400 when the class is not scheduled", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "l1", role: "STUDENT_LEARNER" } });
    tutorClassFindUnique.mockResolvedValue({ ...futureClass, status: "COMPLETED" });
    enrollmentFindUnique.mockResolvedValue({ id: "e1" });

    const res = await DELETE(makeRequest("DELETE"), makeParams());
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/already completed or cancelled/i);
    expect(enrollmentDelete).not.toHaveBeenCalled();
  });

  it("rejects duplicate withdrawal without another notification", async () => {
    getServerSessionMock.mockResolvedValue(learner);
    tutorClassFindUnique.mockResolvedValue(futureClass);
    enrollmentFindUnique.mockResolvedValue({ id: "e1", withdrawnAt: new Date() });
    expect((await DELETE(makeRequest("DELETE"), makeParams())).status).toBe(404);
    expect(enrollmentUpdate).not.toHaveBeenCalled();
    expect(notificationCreate).not.toHaveBeenCalled();
  });

  it("returns 200 on successful unenrollment and notifies the tutor", async () => {
    getServerSessionMock.mockResolvedValue(learner);
    tutorClassFindUnique.mockResolvedValue(futureClass);
    enrollmentFindUnique.mockResolvedValue({ id: "e1" });
    enrollmentDelete.mockResolvedValue({ id: "e1" });

    const res = await DELETE(makeRequest("DELETE"), makeParams());
    expect(res.status).toBe(200);
    expect(enrollmentUpdate).toHaveBeenCalledWith({ where: { id: "e1" }, data: { withdrawnAt: expect.any(Date) } });
    expect(enrollmentDelete).not.toHaveBeenCalled();
    expect(topicRequestUpdateMany).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: { status: "ACCEPTED" },
    });
    expect(notificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userId: "tutorU1", type: "CLASS_ENROLLMENT_DROPPED" }) })
    );
  });
});
