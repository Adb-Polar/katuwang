import { lockSessionTestRow, lockActiveQuestions, QuestionWriteError } from "@/lib/questionLocks";
import { NextRequest, NextResponse } from "next/server";
import { getActiveServerSession } from "@/lib/serverSession";
import { prisma } from "@/lib/prisma";
import { sessionTestStatusSchema } from "@/lib/validations/sessionTest";
import { isAccessError, loadOwnedSession } from "@/lib/sessionTestAccess";
import { notifyMany } from "@/lib/notifications";
import { getSetting } from "@/lib/settings";

type Ctx = { params: Promise<{ classId: string; sessionId: string }> };

// ─── PATCH: Publish the test, open the post-test, or close a test window ───
export async function PATCH(req: NextRequest, { params }: Ctx) {
  try {
    const session = await getActiveServerSession();
    const { classId, sessionId } = await params;

    if (!session || session.user.role !== "STUDENT_TUTOR") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const owned = await loadOwnedSession(session.user.id, classId, sessionId);
    if (isAccessError(owned)) {
      return NextResponse.json({ error: owned.error }, { status: owned.status });
    }
    if (!owned.test) {
      return NextResponse.json({ error: "Test not found." }, { status: 404 });
    }

    const body = await req.json();
    const result = sessionTestStatusSchema.safeParse(body);
    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || "Invalid inputs.";
      return NextResponse.json({ error: errorMsg, fieldErrors: result.error.issues.map(({ path, message }) => ({ path, message })) }, { status: 400 });
    }

    const { status } = result.data;
    const now = new Date();

    if (status === "PUBLISHED") {
      if (!(await getSetting("sessionTestsEnabled"))) {
        return NextResponse.json({ error: "Session tests are disabled." }, { status: 403 });
      }
      if (owned.test.status !== "DRAFT") {
        return NextResponse.json({ error: "Only a draft test can be published." }, { status: 409 });
      }
      if (owned.test.questions.length === 0) {
        return NextResponse.json({ error: "Add at least one question before publishing." }, { status: 400 });
      }

      const updated = await prisma.$transaction(async (tx) => {
        await lockSessionTestRow(tx, owned.test!.id);
        const current = await tx.sessionTest.findUniqueOrThrow({ where: { id: owned.test!.id }, include: { questions: { select: { questionId: true } } } });
        if (current.status !== "DRAFT") throw new QuestionWriteError("Only a draft test can be published.");
        if (!current.questions.length) throw new QuestionWriteError("Add at least one question before publishing.", 400);
        await lockActiveQuestions(tx, current.questions.map(question => question.questionId));
        const t = await tx.sessionTest.update({
          where: { id: owned.test!.id },
          data: { status: "PUBLISHED", publishedAt: now },
        });

        if (owned.session.status === "SCHEDULED") {
          const learners = await tx.classEnrollment.findMany({
            where: { classId, withdrawnAt: null },
            select: { learnerId: true },
          });
          await notifyMany(
            tx,
            learners.map((l) => l.learnerId),
            "SESSION_PRETEST_OPEN",
            `A pre-test is now open for your upcoming "${owned.session.topic}" session.`,
            `/learner/classes/${classId}/sessions/${sessionId}/test/pre`,
          );
        }

        return t;
      }, { isolationLevel: "ReadCommitted", timeout: 15_000 });

      return NextResponse.json(updated);
    }

    if (status === "PRETEST_CLOSED") {
      if (owned.test.status !== "PUBLISHED" || owned.test.pretestClosedAt || owned.test.posttestOpenedAt) {
        return NextResponse.json({ error: "Only an open pre-test can be closed." }, { status: 409 });
      }
      if (owned.session.status !== "SCHEDULED") {
        return NextResponse.json({ error: "The pre-test window has already ended." }, { status: 409 });
      }
      const updated = await prisma.sessionTest.update({
        where: { id: owned.test.id },
        data: { pretestClosedAt: now },
      });
      return NextResponse.json(updated);
    }

    if (status === "POSTTEST_OPEN") {
      if (!(await getSetting("sessionTestsEnabled"))) {
        return NextResponse.json({ error: "Session tests are disabled." }, { status: 403 });
      }
      if (owned.test.status !== "PUBLISHED" || owned.test.posttestOpenedAt) {
        return NextResponse.json({ error: "Only a published test without an open post-test can be posted." }, { status: 409 });
      }
      if (owned.session.status === "CANCELLED") {
        return NextResponse.json({ error: "A cancelled session cannot have a post-test." }, { status: 409 });
      }
      const updated = await prisma.$transaction(async (tx) => {
        const t = await tx.sessionTest.update({
          where: { id: owned.test!.id },
          data: { posttestOpenedAt: now, pretestClosedAt: owned.test!.pretestClosedAt ?? now },
        });
        const learners = await tx.classEnrollment.findMany({
          where: { classId, withdrawnAt: null },
          select: { learnerId: true },
        });
        await notifyMany(
          tx,
          learners.map((l) => l.learnerId),
          "SESSION_POSTTEST_OPEN",
          `A post-test is now open for your "${owned.session.topic}" session.`,
          `/learner/classes/${classId}/sessions/${sessionId}/test/post`,
        );
        return t;
      });
      return NextResponse.json(updated);
    }

    // status === "CLOSED"
    if (owned.test.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Only a published test can be closed." }, { status: 409 });
    }
    if (!owned.test.posttestOpenedAt && owned.session.status !== "CANCELLED") {
      return NextResponse.json({ error: "Post the post-test before closing all testing." }, { status: 409 });
    }
    const updated = await prisma.sessionTest.update({
      where: { id: owned.test.id },
      data: { status: "CLOSED", closedAt: now },
    });
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof QuestionWriteError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Error updating session test status:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
