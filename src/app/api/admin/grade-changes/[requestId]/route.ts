import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AUDIT_ACTIONS, AUDIT_TARGET_TYPES } from "@/lib/auditLog";
import { requireAdminSession } from "@/lib/permissions";
import { notify } from "@/lib/notifications";
import { gradeLabel } from "@/lib/gradeLevels";
import { reviewGradeChangeSchema } from "@/lib/validations/gradeChange";

// ─── PATCH: Approve (applies the new grade) or Reject a Pending Request ─────
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ requestId: string }> }) {
  const auth = await requireAdminSession();
  if (!auth.authorized) return auth.response;

  try {
    const { requestId } = await params;
    const result = reviewGradeChangeSchema.safeParse(await req.json().catch(() => null));
    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || "Invalid inputs.";
      return NextResponse.json({ error: errorMsg, fieldErrors: result.error.issues.map(({ path, message }) => ({ path, message })) }, { status: 400 });
    }
    const approved = result.data.decision === "APPROVE";
    const reviewNote = result.data.note || null;
    const adminId = auth.session.user.id;

    const existing = await prisma.gradeLevelChangeRequest.findUnique({
      where: { id: requestId },
      select: { id: true, userId: true, toGrade: true, status: true, user: { select: { role: true } } },
    });
    if (!existing) return NextResponse.json({ error: "Request not found." }, { status: 404 });
    if (existing.status !== "PENDING") {
      return NextResponse.json({ error: "This request has already been decided or cancelled." }, { status: 409 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Claim the row only while it is still pending: a second admin, or the
      // student cancelling at the same moment, makes this a no-op.
      const claimed = await tx.gradeLevelChangeRequest.updateMany({
        where: { id: requestId, status: "PENDING" },
        data: { status: approved ? "APPROVED" : "REJECTED", reviewedById: adminId, reviewedAt: new Date(), reviewNote },
      });
      if (claimed.count === 0) return null;

      if (approved) {
        await tx.user.update({ where: { id: existing.userId }, data: { gradeLevel: existing.toGrade } });
      }
      await tx.auditLog.create({
        data: {
          adminId,
          action: approved ? AUDIT_ACTIONS.GRADE_CHANGE_APPROVED : AUDIT_ACTIONS.GRADE_CHANGE_REJECTED,
          targetType: AUDIT_TARGET_TYPES.GRADE_CHANGE_REQUEST,
          targetId: requestId,
          reason: reviewNote,
        },
      });
      const profileLink = existing.user.role === "STUDENT_TUTOR" ? "/tutor/profile/edit" : "/learner/profile/edit";
      await notify(
        tx,
        existing.userId,
        approved ? "GRADE_CHANGE_APPROVED" : "GRADE_CHANGE_REJECTED",
        approved
          ? `Your grade level is now ${gradeLabel(existing.toGrade)}.`
          : `Your request to change your grade to ${gradeLabel(existing.toGrade)} was not approved.${reviewNote ? ` Note: ${reviewNote}` : ""}`,
        profileLink
      );
      return tx.gradeLevelChangeRequest.findUniqueOrThrow({
        where: { id: requestId },
        select: { id: true, status: true, reviewedAt: true, reviewNote: true },
      });
    });

    if (!updated) {
      return NextResponse.json({ error: "This request has already been decided or cancelled." }, { status: 409 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error reviewing grade-change request:", error);
    return NextResponse.json({ error: "An unexpected error occurred. Please try again." }, { status: 500 });
  }
}
