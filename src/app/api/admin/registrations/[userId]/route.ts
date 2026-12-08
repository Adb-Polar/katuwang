import { isAdminRole } from "@/lib/permissions";
import { NextRequest, NextResponse } from "next/server";
import { getActiveServerSession } from "@/lib/serverSession";
import { prisma } from "@/lib/prisma";
import { reviewRegistrationSchema } from "@/lib/validations/admin";
import { AUDIT_ACTIONS, AUDIT_TARGET_TYPES } from "@/lib/auditLog";
import { notify } from "@/lib/notifications";
import { sendMail, renderRegistrationApprovedEmail, renderRegistrationDeclinedEmail } from "@/lib/mail";

// ─── PATCH: Approve or Decline a Pending Registration ─────────────────────────
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getActiveServerSession();
    const { userId } = await params;

    if (!session || !isAdminRole(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true, email: true, firstName: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (targetUser.status !== "PENDING") {
      return NextResponse.json(
        { error: "This account is not awaiting approval." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const result = reviewRegistrationSchema.safeParse(body);

    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || "Invalid inputs.";
      return NextResponse.json({ error: errorMsg, fieldErrors: result.error.issues.map(({ path, message }) => ({ path, message })) }, { status: 400 });
    }

    const { decision, reason } = result.data;
    const approved = decision === "APPROVE";

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: userId },
        data: approved
          ? { status: "ACTIVE", statusReason: null, statusUpdatedAt: new Date() }
          : { status: "DECLINED", statusReason: reason || null, statusUpdatedAt: new Date() },
        select: { id: true, anonymousId: true, status: true, statusReason: true },
      });

      await tx.auditLog.create({
        data: {
          adminId: session.user.id,
          action: approved ? AUDIT_ACTIONS.USER_APPROVED : AUDIT_ACTIONS.USER_DECLINED,
          targetType: AUDIT_TARGET_TYPES.USER,
          targetId: userId,
          reason: reason || null,
        },
      });

      // In-app notice for an approved applicant; a DECLINED account can't sign in,
      // so it gets the email below only.
      if (approved) {
        await notify(
          tx,
          userId,
          "REGISTRATION_APPROVED",
          "Your account has been approved. Welcome to Katuwang!",
          "/dashboard"
        );
      }

      return u;
    });

    // The applicant can't sign in while PENDING, so email is how they learn the
    // outcome. Best effort: the decision is already saved.
    try {
      await sendMail({
        to: targetUser.email,
        ...(approved
          ? renderRegistrationApprovedEmail(targetUser.firstName)
          : renderRegistrationDeclinedEmail(targetUser.firstName, reason || null)),
      });
    } catch (mailError) {
      console.error("[registrations] failed to send the decision email:", mailError);
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error reviewing registration:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
