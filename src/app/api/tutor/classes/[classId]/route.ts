import { issueClassCertificates } from "@/lib/certificates/issuance";
import { scheduleCertificateJobs } from "@/lib/certificates/background";
import { catalogFailureResponse } from "@/lib/catalogError";
import { profilePictureActionError } from "@/lib/profilePicturePolicy";
import { missingRequestedTopics } from "@/lib/requestTopicCoverage";
import { updateTopicRequest } from "@/lib/updateTopicRequest";
import { NextRequest, NextResponse } from "next/server";
import { getActiveServerSession } from "@/lib/serverSession";
import { prisma } from "@/lib/prisma";
import { lockClassRow, ClassWriteError } from "@/lib/classLocks";

import { classDetailsSchema, hasLocationOrMeetingLink } from "@/lib/validations/class";
import { normalizeTopic } from "@/lib/normalizeTopic";
import { classTeachingError } from "@/lib/classTeachingPolicy";
import { notify, notifyMany } from "@/lib/notifications";


export const maxDuration = 300;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ classId: string }> }
) {
  try {
    const session = await getActiveServerSession();
    const { classId } = await params;

    if (!session || session.user.role !== "STUDENT_TUTOR") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const existingClass = await prisma.tutorClass.findUnique({
      where: { id: classId },
      include: {
        topics: { select: { topic: true } },
        sessions: { select: { topic: true } },
        _count: {
          select: { enrollments: { where: { withdrawnAt: null } } },
        },
      },
    });

    if (!existingClass) {
      return NextResponse.json({ error: "Class not found." }, { status: 404 });
    }

    const tutorProfile = await prisma.tutorProfile.findUnique({
      where: { userId: session.user.id },
      select: { id: true, user: { select: { gradeLevel: true, image: true } } },
    });

    if (!tutorProfile || existingClass.tutorProfileId !== tutorProfile.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (existingClass.status === "SUSPENDED" || existingClass.status === "BANNED") {
      return NextResponse.json(
        { error: "This class was suspended or banned by an administrator and can't be modified." },
        { status: 403 }
      );
    }

    const body = await req.json();

    // Custom status validation check if provided
    if (body.status && !["SCHEDULED", "COMPLETED", "CANCELLED"].includes(body.status)) {
      return NextResponse.json({ error: "Invalid class status." }, { status: 400 });
    }

    // Validate using Zod (partial update — class-level fields only, not sessions)
    const result = classDetailsSchema.partial().safeParse(body);
    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || "Invalid inputs.";
      return NextResponse.json({ error: errorMsg, fieldErrors: result.error.issues.map(({ path, message }) => ({ path, message })) }, { status: 400 });
    }

    const { topics: rawTopics, subject: rawSubject, ...updates } = result.data;

    const subjectUpdate = rawSubject !== undefined ? { subject: rawSubject } : {};

    if (updates.published === true) {
      const pictureError = await profilePictureActionError("PUBLISH_CLASS", tutorProfile.user?.image);
      if (pictureError) return NextResponse.json({ error: pictureError }, { status: 400 });
    }

    // Normalize + de-duplicate topics (case-insensitive); custom topics allowed.
    const topics = rawTopics
      ? [
          ...new Map(
            rawTopics
              .map((t) => normalizeTopic(t))
              .filter((t) => t.length >= 2)
              .map((t) => [t.toLowerCase(), t] as const)
          ).values(),
        ]
      : undefined;

    if (rawTopics && (!topics || topics.length === 0)) {
      return NextResponse.json({ error: "Please select at least one topic." }, { status: 400 });
    }

    if ("building" in updates || "room" in updates || "meetingLink" in updates) {
      const effective = {
        building: updates.building ?? existingClass.building ?? "",
        room: updates.room ?? existingClass.room ?? "",
        meetingLink: updates.meetingLink ?? existingClass.meetingLink ?? "",
      };
      if (!hasLocationOrMeetingLink(effective)) {
        return NextResponse.json(
          { error: "Please provide a location (building/room) or a meeting link." },
          { status: 400 }
        );
      }
    }

    // Capacity validation if updating maxStudents
    if (updates.maxStudents !== undefined) {
      if (updates.maxStudents < existingClass._count.enrollments) {
        return NextResponse.json(
          { error: `Cannot reduce capacity below the current enrollment count of ${existingClass._count.enrollments}.` },
          { status: 400 }
        );
      }
    }

    // Block removing a topic that's currently used by one of the class's sessions
    if (topics) {
      const keptKeys = new Set(topics.map((t) => t.toLowerCase()));
      const currentTopics = existingClass.topics.map((t) => t.topic);
      const removedTopics = currentTopics.filter((t) => !keptKeys.has(normalizeTopic(t).toLowerCase()));
      const usedTopics = new Set(existingClass.sessions.map((s) => s.topic));
      const blockedRemovals = removedTopics.filter((t) => usedTopics.has(t));

      if (blockedRemovals.length > 0) {
        return NextResponse.json(
          { error: `Cannot remove topic(s) currently used by a session: ${blockedRemovals.join(", ")}.` },
          { status: 400 }
        );
      }
    }

    // Always check the resulting scope, including retained fields. A description-only
    // edit must not bypass a revoked certification or a changed tutor grade.
    // Cancellation/completion remain available so tutors can stop an ineligible class.
    const stoppingClass = body.status === "CANCELLED" || body.status === "COMPLETED";
    const changesScope = rawSubject !== undefined || rawTopics !== undefined || "gradeLevel" in updates;
    if (!stoppingClass || changesScope || updates.published === true) {
      const teachingError = await classTeachingError({
        tutorProfileId: tutorProfile.id,
        tutorGradeLevel: tutorProfile.user?.gradeLevel ?? session.user.gradeLevel ?? null,
        subject: rawSubject ?? existingClass.subject,
        gradeLevel: "gradeLevel" in updates ? updates.gradeLevel ?? null : existingClass.gradeLevel,
        topics: topics ?? existingClass.topics.map(({ topic }) => topic),
      });
      if (teachingError) return NextResponse.json({ error: teachingError }, { status: 400 });
      const selectedTopics = new Set((topics ?? existingClass.topics.map(({ topic }) => topic))
        .map((topic) => normalizeTopic(topic).toLowerCase()));
      if (existingClass.sessions.some(({ topic }) => !selectedTopics.has(normalizeTopic(topic).toLowerCase()))) {
        return NextResponse.json({ error: "Every session's topic must be one of the class's selected topics." }, { status: 400 });
      }
    }

    // Cancelling/completing the whole class cascades to every still-SCHEDULED session
    const newStatus = body.status as "SCHEDULED" | "COMPLETED" | "CANCELLED" | undefined;

    const updatedClass = await prisma.$transaction(async (tx) => {
      await lockClassRow(tx, classId);
      if (newStatus) {
        const live = await tx.tutorClass.findUnique({ where: { id: classId }, include: { topics: true, sessions: true } });
        if (!live || live.tutorProfileId !== tutorProfile.id) throw new ClassWriteError("Forbidden.", 403);
        if (live.status === "COMPLETED") {
          if (newStatus !== "COMPLETED") throw new ClassWriteError("A completed class cannot be reopened or cancelled.", 409);
          return live;
        }
        if (live.status !== "SCHEDULED") throw new ClassWriteError("Only a scheduled class can be completed or cancelled.", 409);
        if (newStatus === "COMPLETED" && !live.sessions.some(s => s.status !== "CANCELLED")) {
          throw new ClassWriteError("A class needs at least one non-cancelled session before completion.", 400);
        }
      }
      if (topics || rawSubject !== undefined) {
        const requests = await tx.topicRequest.findMany({
          where: { fulfilledClassId: classId, status: { in: ["ACCEPTED", "ENROLLED", "FULFILLED"] } },
          select: { subject: true, topics: { select: { topic: true } } },
        });
        for (const request of requests) {
          if ((rawSubject !== undefined && rawSubject !== request.subject) ||
            (topics && missingRequestedTopics(request.topics.map(({ topic }) => topic), topics).length > 0)) {
            throw new ClassWriteError("This class must keep the subject and every topic promised to its linked requests.", 400);
          }
        }
      }
      if (updates.maxStudents !== undefined) {
        const enrollmentCount = await tx.classEnrollment.count({ where: { classId, withdrawnAt: null } });
        if (updates.maxStudents < enrollmentCount) {
          throw new ClassWriteError(`Cannot reduce capacity below the current enrollment count of ${enrollmentCount}.`, 400);
        }
      }
      if (newStatus === "COMPLETED") {
        await tx.sessionTest.updateMany({
          where: { session: { classId, status: "SCHEDULED" }, pretestClosedAt: null }, data: { pretestClosedAt: new Date() },
        });
      }

      if (newStatus === "CANCELLED" || newStatus === "COMPLETED") {
        await tx.classSession.updateMany({
          where: { classId, status: "SCHEDULED" },
          data: { status: newStatus },
        });
      }

      const result = await tx.tutorClass.update({
        where: { id: classId },
        data: {
          ...updates,
          ...subjectUpdate,
          ...(newStatus ? { status: newStatus } : {}),
          ...(newStatus === "COMPLETED" ? { completedAt: new Date() } : {}),
          ...(topics
            ? { topics: { deleteMany: {}, create: topics.map((topic) => ({ topic })) } }
            : {}),
        },
        include: { topics: true, sessions: { orderBy: { scheduledAt: "asc" } } },
      });

      if (newStatus === "COMPLETED") await issueClassCertificates(tx, classId);

      // Cascade to any topic request that was accepted into this class.
      if (newStatus === "COMPLETED" || newStatus === "CANCELLED") {
        const linkedRequests = await tx.topicRequest.findMany({
          where: { fulfilledClassId: classId, status: { in: ["ACCEPTED", "ENROLLED"] } },
          select: { id: true, learnerId: true, subject: true },
        });

        for (const r of linkedRequests) {
          if (newStatus === "COMPLETED") {
            await updateTopicRequest(tx, r.id, { status: "FULFILLED" }, session.user.id);
            await notify(
              tx,
              r.learnerId,
              "TOPIC_REQUEST_FULFILLED",
              `Your ${r.subject} class was completed.`,
              `/learner/classes/${classId}`
            );
          } else {
            await updateTopicRequest(tx, r.id, { status: "OPEN", fulfilledClass: { disconnect: true } }, session.user.id);
            await notify(
              tx,
              r.learnerId,
              "TOPIC_REQUEST_REOPENED",
              `Your ${r.subject} class was cancelled. Your request is open again.`,
              `/learner/requests/${r.id}`
            );
          }
        }

        // Notify every other enrolled learner (those who joined by browsing, not
        // via a topic request — the request-linked ones are covered just above).
        const linkedLearnerIds = new Set(linkedRequests.map((r) => r.learnerId));
        const enrolments = await tx.classEnrollment.findMany({
          where: { classId, withdrawnAt: null },
          select: { learnerId: true },
        });
        const targets = enrolments
          .map((e) => e.learnerId)
          .filter((id) => !linkedLearnerIds.has(id));

        await notifyMany(
          tx,
          targets,
          newStatus === "COMPLETED" ? "CLASS_COMPLETED" : "CLASS_CANCELLED",
          newStatus === "COMPLETED"
            ? `Your ${result.subject} class (${result.code}) has been completed.`
            : `Your ${result.subject} class (${result.code}) was cancelled by the tutor.`,
          `/learner/classes/${classId}`
        );
      }

      return result;
    });

    if (newStatus === "COMPLETED") scheduleCertificateJobs(classId);

    return NextResponse.json({
      ...updatedClass,
      topics: updatedClass.topics.map((t) => t.topic),
    });
  } catch (error) {
    const catalogFailure = catalogFailureResponse(error);
    if (catalogFailure) return catalogFailure;
    if (error instanceof ClassWriteError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Error updating tutor class:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ classId: string }> }
) {
  try {
    const session = await getActiveServerSession();
    const { classId } = await params;

    if (!session || session.user.role !== "STUDENT_TUTOR") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const tutorProfile = await prisma.tutorProfile.findUnique({ where: { userId: session.user.id }, select: { id: true } });
    if (!tutorProfile) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

    await prisma.$transaction(async (tx) => {
      await lockClassRow(tx, classId);
      const existingClass = await tx.tutorClass.findUnique({
        where: { id: classId }, include: { _count: { select: { enrollments: true } } },
      });
      if (!existingClass) throw new ClassWriteError("Class not found.", 404);
      if (existingClass.tutorProfileId !== tutorProfile.id) throw new ClassWriteError("Forbidden.", 403);
      if (existingClass._count.enrollments > 0) throw new ClassWriteError("Cannot delete a class with enrollment history. Please cancel the class instead.", 400);
      if (await tx.sessionTest.findFirst({ where: { session: { classId } }, select: { id: true } })) {
        throw new ClassWriteError("This class has assessment records. Cancel it instead to preserve history.", 409);
      }
      const linkedRequests = await tx.topicRequest.findMany({
        where: { fulfilledClassId: classId, status: "ACCEPTED" },
        select: { id: true, learnerId: true, subject: true },
      });

      for (const r of linkedRequests) {
        await updateTopicRequest(tx, r.id, { status: "OPEN", fulfilledClass: { disconnect: true } }, session.user.id);
        await notify(
          tx,
          r.learnerId,
          "TOPIC_REQUEST_REOPENED",
          `Your ${r.subject} class was cancelled. Your request is open again.`,
          `/learner/requests/${r.id}`
        );
      }

      await tx.tutorClass.delete({ where: { id: classId } });
    }, { isolationLevel: "ReadCommitted", timeout: 15_000 });

    return NextResponse.json({ message: "Class deleted successfully." });
  } catch (error) {
    const catalogFailure = catalogFailureResponse(error);
    if (catalogFailure) return catalogFailure;
    if (error instanceof ClassWriteError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2003") {
      return NextResponse.json({ error: "This class has assessment records. Cancel it instead to preserve history." }, { status: 409 });
    }
    console.error("Error deleting tutor class:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
