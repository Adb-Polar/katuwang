import { profilePictureActionError } from "@/lib/profilePicturePolicy";
import { updateTopicRequest } from "@/lib/updateTopicRequest";
import { NextRequest, NextResponse } from "next/server";
import { getActiveServerSession } from "@/lib/serverSession";
import { prisma } from "@/lib/prisma";
import { lockClassRow, ClassWriteError } from "@/lib/classLocks";
import { reinstateExpiredClasses } from "@/lib/moderation";
import { hasClassStarted } from "@/lib/classQueries";
import { isStudentEligibleForClass } from "@/lib/gradeLevels";
import { notify } from "@/lib/notifications";
import { findLearnerSessionConflict } from "@/lib/classSessions";
import { subjectDisplayLabel } from "@/lib/displayLabels";
import { formatDateTime } from "@/lib/datetime";

// ─── POST: Enroll in a Class ──────────────────────────────────────────────────
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ classId: string }> }
) {
  try {
    const session = await getActiveServerSession();
    const { classId } = await params;

    if (!session || session.user.role !== "STUDENT_LEARNER") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    await reinstateExpiredClasses();

    return await prisma.$transaction(async (tx) => {
      await lockClassRow(tx, classId);
      // A class lock protects capacity; the account lock also serializes this
      // learner's simultaneous enrollments into different classes.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${session.user.id} FOR UPDATE`;
      const existingClass = await tx.tutorClass.findUnique({
        where: { id: classId },
        include: {
          sessions: true,
          _count: { select: { enrollments: { where: { withdrawnAt: null } } } },
          tutorProfile: { select: { userId: true, user: { select: { gradeLevel: true, status: true } } } },
        },
      });

      if (!existingClass) {
        return NextResponse.json({ error: "Class not found." }, { status: 404 });
      }

      const learner = await tx.user.findUnique({
        where: { id: session.user.id },
        select: { gradeLevel: true, image: true },
      });

      const pictureError = await profilePictureActionError("ENROLL", learner?.image, tx);
      if (pictureError) return NextResponse.json({ error: pictureError }, { status: 400 });

      const learnerGrade = learner?.gradeLevel ?? session.user.gradeLevel ?? null;
      const tutorGrade = existingClass.tutorProfile?.user?.gradeLevel ?? null;

      const tutorStatus = existingClass.tutorProfile?.user?.status;
      if (tutorStatus && tutorStatus !== "ACTIVE") {
        return NextResponse.json({ error: "This class is not available for enrollment." }, { status: 403 });
      }

      if (!isStudentEligibleForClass(learnerGrade, tutorGrade, existingClass.gradeLevel)) {
        return NextResponse.json({ error: "This class is not available for enrollment." }, { status: 403 });
      }

      if (existingClass.status !== "SCHEDULED" || !existingClass.published) {
        return NextResponse.json(
          { error: "This class is no longer accepting enrollments." },
          { status: 400 }
        );
      }

      const hasUpcomingSession = existingClass.sessions.some(
        (s) => s.status === "SCHEDULED" && new Date(s.scheduledAt).getTime() > Date.now()
      );
      if (!hasUpcomingSession) {
        return NextResponse.json(
          { error: "This class has no upcoming sessions to enroll in." },
          { status: 400 }
        );
      }

      // Enrollment closes when the first non-cancelled session starts, even if
      // later sessions are still upcoming. Recheck after acquiring the class lock.
      if (hasClassStarted(existingClass.sessions)) {
        return NextResponse.json({ error: "This class has already started and is no longer accepting enrollments." }, { status: 400 });
      }

      if (existingClass._count.enrollments >= existingClass.maxStudents) {
        return NextResponse.json(
          { error: "This class is already full." },
          { status: 409 }
        );
      }

      const existingEnrollment = await tx.classEnrollment.findUnique({
        where: { classId_learnerId: { classId, learnerId: session.user.id } },
      });

      if (existingEnrollment && !existingEnrollment.withdrawnAt) {
        return NextResponse.json(
          { error: "You are already enrolled in this class." },
          { status: 409 }
        );
      }
      const conflict = await findLearnerSessionConflict(session.user.id, classId, existingClass.sessions, tx);
      if (conflict) {
        return NextResponse.json(
          {
            error: `Schedule conflict: a session in this class overlaps your ${subjectDisplayLabel(conflict.subject)} class (${conflict.classCode}) on ${formatDateTime(conflict.scheduledAt)}.`,
          },
          { status: 409 }
        );
      }
      const created = existingEnrollment
        ? await tx.classEnrollment.update({ where: { id: existingEnrollment.id }, data: { withdrawnAt: null } })
        : await tx.classEnrollment.create({ data: { classId, learnerId: session.user.id } });

      const linkedRequests = await tx.topicRequest.findMany({ where: { fulfilledClassId: classId, learnerId: session.user.id, status: "ACCEPTED" }, select: { id: true } });
      for (const request of linkedRequests) await updateTopicRequest(tx, request.id, { status: "ENROLLED" }, session.user.id);

      await notify(
        tx,
        existingClass.tutorProfile.userId,
        "CLASS_ENROLLMENT_NEW",
        `${session.user.anonymousId} enrolled in your ${existingClass.subject} class (${existingClass.code}).`,
        `/tutor/classes/${classId}`
      );

      return NextResponse.json(created, { status: 201 });
    }, { isolationLevel: "ReadCommitted", timeout: 15_000 });
  } catch (error) {
    if (error instanceof ClassWriteError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Error enrolling in class:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}

// ─── DELETE: Unenroll from a Class ────────────────────────────────────────────
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ classId: string }> }
) {
  try {
    const session = await getActiveServerSession();
    const { classId } = await params;

    if (!session || session.user.role !== "STUDENT_LEARNER") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    return await prisma.$transaction(async (tx) => {
      await lockClassRow(tx, classId);
      const existingClass = await tx.tutorClass.findUnique({
        where: { id: classId },
        select: { status: true, code: true, subject: true, tutorProfile: { select: { userId: true } } },
      });
      if (!existingClass) return NextResponse.json({ error: "Class not found." }, { status: 404 });
      const existingEnrollment = await tx.classEnrollment.findUnique({ where: { classId_learnerId: { classId, learnerId: session.user.id } } });
      if (!existingEnrollment || existingEnrollment.withdrawnAt) return NextResponse.json({ error: "You are not enrolled in this class." }, { status: 404 });
      if (existingClass.status !== "SCHEDULED") return NextResponse.json({ error: "Cannot unenroll from a class that is already completed or cancelled." }, { status: 400 });
      await tx.classEnrollment.update({ where: { id: existingEnrollment.id }, data: { withdrawnAt: new Date() } });
      const linkedRequests = await tx.topicRequest.findMany({ where: { fulfilledClassId: classId, learnerId: session.user.id, status: "ENROLLED" }, select: { id: true } });
      for (const request of linkedRequests) await updateTopicRequest(tx, request.id, { status: "ACCEPTED" }, session.user.id);
      await notify(tx, existingClass.tutorProfile.userId, "CLASS_ENROLLMENT_DROPPED", `${session.user.anonymousId} left your ${existingClass.subject} class (${existingClass.code}).`, `/tutor/classes/${classId}`);
      return NextResponse.json({ message: "Unenrolled successfully. Your learning history is retained." });
    }, { isolationLevel: "ReadCommitted", timeout: 15_000 });
  } catch (error) {
    if (error instanceof ClassWriteError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Error unenrolling from class:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
