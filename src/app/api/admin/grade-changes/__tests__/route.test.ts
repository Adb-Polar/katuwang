import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const m = vi.hoisted(() => ({ session: vi.fn(), findMany: vi.fn(), count: vi.fn() }));

vi.mock("@/lib/serverSession", () => ({ getActiveServerSession: m.session }));
vi.mock("@/lib/prisma", () => ({
  prisma: { gradeLevelChangeRequest: { findMany: m.findMany, count: m.count } },
}));

import { GET } from "../route";

const get = (query = "") => GET(new NextRequest(`http://localhost/api/admin/grade-changes${query}`));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.session.mockResolvedValue({ user: { id: "A1", role: "ADMIN" } });
  m.findMany.mockResolvedValue([]);
  m.count.mockResolvedValue(0);
});

describe("GET /api/admin/grade-changes", () => {
  it("401 signed out, 403 for a student", async () => {
    m.session.mockResolvedValue(null);
    expect((await get()).status).toBe(401);
    m.session.mockResolvedValue({ user: { id: "L1", role: "STUDENT_LEARNER" } });
    expect((await get()).status).toBe(403);
  });

  it("lists pending requests oldest first by default", async () => {
    m.count.mockResolvedValueOnce(2).mockResolvedValueOnce(2);
    const res = await get();
    expect(res.status).toBe(200);
    expect(m.findMany.mock.calls[0][0]).toMatchObject({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, skip: 0, take: 10 });
    expect(await res.json()).toMatchObject({ total: 2, pendingCount: 2 });
  });

  it("honours a status tab and falls back to PENDING for an unknown one", async () => {
    await get("?status=APPROVED&page=2");
    expect(m.findMany.mock.calls[0][0]).toMatchObject({ where: { status: "APPROVED" }, skip: 10 });
    await get("?status=BOGUS");
    expect(m.findMany.mock.calls[1][0].where).toEqual({ status: "PENDING" });
  });

  it("narrows to one request when a notification link passes ?id=", async () => {
    await get("?id=g9");
    expect(m.findMany.mock.calls[0][0].where).toEqual({ status: "PENDING", id: "g9" });
  });

  it("is available to the super admin", async () => {
    m.session.mockResolvedValue({ user: { id: "S1", role: "SUPER_ADMIN" } });
    expect((await get()).status).toBe(200);
  });

  it("500 when the database fails", async () => {
    m.findMany.mockRejectedValue(new Error("db down"));
    expect((await get()).status).toBe(500);
  });
});
