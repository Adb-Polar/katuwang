import { isAdminRole } from "@/lib/permissions";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_PAGE_SIZE } from "@/lib/pagination";
import { getActiveServerSession } from "@/lib/serverSession";
import { Prisma, ClassAppealStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseSort } from "@/lib/sortParams";

const DEFAULT_PAGE_SIZE = ADMIN_PAGE_SIZE;

const APPEAL_SORT_COLUMN: Record<string, "createdAt" | "reviewedAt" | "status"> = {
  createdAt: "createdAt",
  reviewedAt: "reviewedAt",
  status: "status",
};

// ─── GET: List class appeals (tabbed / paginated) ──────────────────────────
export async function GET(req: NextRequest) {
  try {
    const session = await getActiveServerSession();

    if (!session || !isAdminRole(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status");
    const status: ClassAppealStatus =
      statusParam && statusParam in ClassAppealStatus
        ? (statusParam as ClassAppealStatus)
        : "PENDING";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number(searchParams.get("pageSize")) || DEFAULT_PAGE_SIZE)
    );
    const { sort, dir } = parseSort(
      searchParams,
      Object.keys(APPEAL_SORT_COLUMN),
      status === "PENDING" ? "createdAt" : "reviewedAt",
      status === "PENDING" ? "asc" : "desc"
    );

    // A notification link narrows the list to the one appeal it is about.
    const focusId = searchParams.get("id")?.slice(0, 64) || null;
    const where: Prisma.ClassAppealWhereInput = { status, ...(focusId ? { id: focusId } : {}) };

    const [rows, total] = await Promise.all([
      prisma.classAppeal.findMany({
        where,
        include: {
          class: {
            select: { id: true, code: true, subject: true, status: true, suspendedReason: true },
          },
          tutorProfile: { select: { user: { select: { id: true, anonymousId: true } } } },
        },
        orderBy: { [APPEAL_SORT_COLUMN[sort]]: dir },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.classAppeal.count({ where }),
    ]);

    const appeals = rows.map(({ tutorProfile, ...a }) => ({ ...a, tutor: tutorProfile.user }));

    return NextResponse.json({ appeals, total, page, pageSize });
  } catch (error) {
    console.error("Error listing class appeals:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
