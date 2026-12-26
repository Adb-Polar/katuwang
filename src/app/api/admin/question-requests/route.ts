import { isAdminRole } from "@/lib/permissions";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_PAGE_SIZE } from "@/lib/pagination";
import { getActiveServerSession } from "@/lib/serverSession";
import { Prisma, QuestionRequestStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const DEFAULT_PAGE_SIZE = ADMIN_PAGE_SIZE;

// ─── GET: List Question Requests (tabbed / filtered / paginated) ─────────────
export async function GET(req: NextRequest) {
  try {
    const session = await getActiveServerSession();

    if (!session || !isAdminRole(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status");
    const status: QuestionRequestStatus =
      statusParam && statusParam in QuestionRequestStatus
        ? (statusParam as QuestionRequestStatus)
        : "OPEN";
    const subject = searchParams.get("subject");
    const q = searchParams.get("q")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number(searchParams.get("pageSize")) || DEFAULT_PAGE_SIZE)
    );

    // A notification link narrows the list to the one request it is about.
    const focusId = searchParams.get("id")?.slice(0, 64) || null;
    const where: Prisma.QuestionRequestWhereInput = {
      status,
      ...(focusId ? { id: focusId } : {}),
      ...(subject ? { subject } : {}),
      ...(q
        ? {
            OR: [
              { topic: { contains: q } },
              { tutorProfile: { user: { anonymousId: { contains: q } } } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.questionRequest.findMany({
        where,
        include: {
          tutorProfile: { select: { user: { select: { id: true, anonymousId: true } } } },
        },
        orderBy: status === "OPEN" ? { createdAt: "asc" } : { resolvedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.questionRequest.count({ where }),
    ]);

    const requests = rows.map(({ tutorProfile, ...r }) => ({ ...r, tutor: tutorProfile.user }));

    return NextResponse.json({ requests, total, page, pageSize });
  } catch (error) {
    console.error("Error listing question requests:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
