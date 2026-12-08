import { NextRequest, NextResponse } from "next/server";
import { getActiveServerSession } from "@/lib/serverSession";
import { prisma } from "@/lib/prisma";
import { notifyMany } from "@/lib/notifications";
import { gradeLabel } from "@/lib/gradeLevels";
import { requestGradeChangeSchema } from "@/lib/validations/gradeChange";

// Learners and tutors change their grade level by request; an admin approves it
// (docs/decisions/0029-grade-level-changes-need-admin-approval.md).

const STUDENT_ROLES = new Set(["STUDENT_LEARNER", "STUDENT_TUTOR"]);

const REQUEST_SELECT = {
  id: true,
  fromGrade: true,
  toGrade: true,
  reason: true,
  status: true,
  reviewNote: true,
  createdAt: true,
  reviewedAt: true,
} as const;

async function studentSession() {
  const session = await getActiveServerSession();
  return session && STUDENT_ROLES.has(session.user.role) ? session : null;
}

// ─── GET: Own Grade + Pending Request + Last Decision ───────────────────────
export async function GET() {
  try {
    const session = await studentSession();
    if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

    const [user, pending, lastDecision] = await Promise.all([
      prisma.user.findUnique({ where: { id: session.user.id }, select: { gradeLevel: true } }),
      prisma.gradeLevelChangeRequest.findFirst({
        where: { userId: session.user.id, status: "PENDING" },
        select: REQUEST_SELECT,
      }),
      prisma.gradeLevelChangeRequest.findFirst({
        where: { userId: session.user.id, status: { in: ["APPROVED", "REJECTED"] } },
        orderBy: { reviewedAt: "desc" },
        select: REQUEST_SELECT,
      }),
    ]);

    return NextResponse.json({ gradeLevel: user?.gradeLevel ?? null, pending, lastDecision });
  } catch (error) {
    console.error("Error loading grade-change request:", error);
    return NextResponse.json({ error: "An unexpected error occurred. Please try again." }, { status: 500 });
  }
}

// ─── POST: Ask for a Grade Change ───────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const session = await studentSession();
    if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

    const body = await req.json().catch(() => null);
    const result = requestGradeChangeSchema.safeParse(body);
    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || "Invalid inputs.";
      return NextResponse.json({ error: errorMsg, fieldErrors: result.error.issues.map(({ path, message }) => ({ path, message })) }, { status: 400 });
    }
    const { toGrade, reason } = result.data;

    const outcome = await prisma.$transaction(async (tx) => {
      // Lock the user row so two quick requests can't both pass the "one pending" check.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${session.user.id} FOR UPDATE`;
      const user = await tx.user.findUnique({
        where: { id: session.user.id },
        select: { gradeLevel: true, anonymousId: true },
      });
      if (!user?.gradeLevel) return { error: "Your account has no grade level to change.", status: 400 } as const;
      if (user.gradeLevel === toGrade) return { error: "That is already your grade level.", status: 400 } as const;

      const pending = await tx.gradeLevelChangeRequest.findFirst({
        where: { userId: session.user.id, status: "PENDING" },
        select: { id: true },
      });
      if (pending) {
        return { error: "You already have a grade change waiting for review. Cancel it first to ask for a different grade.", status: 409 } as const;
      }

      const created = await tx.gradeLevelChangeRequest.create({
        data: { userId: session.user.id, fromGrade: user.gradeLevel, toGrade, reason: reason || null },
        select: REQUEST_SELECT,
      });

      const admins = await tx.user.findMany({
        where: { role: { in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" },
        select: { id: true },
      });
      await notifyMany(
        tx,
        admins.map((a) => a.id),
        "GRADE_CHANGE_REQUEST_NEW",
        `${user.anonymousId} asked to change their grade from ${gradeLabel(user.gradeLevel)} to ${gradeLabel(toGrade)}.`,
        `/admin/grade-changes?id=${created.id}`
      );
      return { created } as const;
    });

    if ("error" in outcome) return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    return NextResponse.json(outcome.created, { status: 201 });
  } catch (error) {
    console.error("Error creating grade-change request:", error);
    return NextResponse.json({ error: "An unexpected error occurred. Please try again." }, { status: 500 });
  }
}

// ─── DELETE: Cancel Own Pending Request ─────────────────────────────────────
export async function DELETE() {
  try {
    const session = await studentSession();
    if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

    const cancelled = await prisma.gradeLevelChangeRequest.updateMany({
      where: { userId: session.user.id, status: "PENDING" },
      data: { status: "CANCELLED" },
    });
    if (cancelled.count === 0) {
      return NextResponse.json({ error: "You have no grade change waiting for review." }, { status: 404 });
    }
    return NextResponse.json({ message: "Grade change request cancelled." });
  } catch (error) {
    console.error("Error cancelling grade-change request:", error);
    return NextResponse.json({ error: "An unexpected error occurred. Please try again." }, { status: 500 });
  }
}
