import { NextRequest, NextResponse } from "next/server";
import type { GradeChangeStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ADMIN_PAGE_SIZE, MAX_PAGE_SIZE } from "@/lib/pagination";
import { requireAdminSession } from "@/lib/permissions";

const STATUSES: GradeChangeStatus[] = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"];

// ─── GET: Grade-change requests (pending, oldest first, by default) ─────────
export async function GET(req: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status") as GradeChangeStatus | null;
    const status: GradeChangeStatus = statusParam && STATUSES.includes(statusParam) ? statusParam : "PENDING";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(searchParams.get("pageSize")) || ADMIN_PAGE_SIZE));
    // A notification link narrows the list to the one request it is about.
    const focusId = searchParams.get("id")?.slice(0, 64) || null;
    const where: Prisma.GradeLevelChangeRequestWhereInput = { status, ...(focusId ? { id: focusId } : {}) };

    const [requests, total, pendingCount] = await Promise.all([
      prisma.gradeLevelChangeRequest.findMany({
        where,
        // Longest-waiting first while pending; most recently decided first otherwise.
        orderBy: status === "PENDING" ? { createdAt: "asc" } : [{ reviewedAt: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          fromGrade: true,
          toGrade: true,
          reason: true,
          status: true,
          reviewNote: true,
          createdAt: true,
          reviewedAt: true,
          user: { select: { id: true, anonymousId: true, firstName: true, lastName: true, role: true, gradeLevel: true, section: true } },
          reviewedBy: { select: { anonymousId: true } },
        },
      }),
      prisma.gradeLevelChangeRequest.count({ where }),
      prisma.gradeLevelChangeRequest.count({ where: { status: "PENDING" } }),
    ]);

    return NextResponse.json({ requests, total, page, pageSize, pendingCount });
  } catch (error) {
    console.error("Error listing grade-change requests:", error);
    return NextResponse.json({ error: "An unexpected error occurred. Please try again." }, { status: 500 });
  }
}
