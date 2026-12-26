import { NextRequest, NextResponse } from "next/server";
import { getActiveServerSession } from "@/lib/serverSession";
import { prisma } from "@/lib/prisma";
import { serializeAttempt } from "@/lib/assessmentSerialize";
import { isPastDeadline } from "@/lib/attemptDeadline";
import { saveAssessmentAnswerSchema } from "@/lib/validations/assessment";

// ─── GET: One of the Tutor's Own Attempts ───────────────────────────────────
// In-progress → questions only. Submitted → full graded review.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await getActiveServerSession();
    const { attemptId } = await params;

    if (!session || session.user.role !== "STUDENT_TUTOR") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: {
        items: { include: { question: { include: { options: true } } } },
        tutorProfile: { select: { userId: true } },
      },
    });

    if (!attempt || attempt.tutorProfile.userId !== session.user.id) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    return NextResponse.json(serializeAttempt(attempt, { reveal: attempt.status !== "IN_PROGRESS", revealAnswers: false }));
  } catch (error) {
    console.error("Error fetching tutor assessment attempt:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}

// ─── PATCH: Save One Answer While the Attempt Runs ──────────────────────────
// Saved answers are what a late submission is graded on, so saving stops at the
// deadline (plus the grace period).
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await getActiveServerSession();
    const { attemptId } = await params;

    if (!session || session.user.role !== "STUDENT_TUTOR") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const result = saveAssessmentAnswerSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: result.error.issues[0]?.message || "Invalid inputs." }, { status: 400 });
    }
    const { questionId, optionId } = result.data;

    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      select: {
        status: true,
        startedAt: true,
        timeLimitMinutes: true,
        tutorProfile: { select: { userId: true } },
        items: {
          where: { questionId },
          select: { id: true, question: { select: { options: { select: { id: true } } } } },
        },
      },
    });

    if (!attempt || attempt.tutorProfile.userId !== session.user.id) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }
    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json({ error: "This attempt has already been submitted." }, { status: 409 });
    }
    if (isPastDeadline(attempt)) {
      return NextResponse.json({ error: "Time is up. Answers can no longer be changed." }, { status: 409 });
    }

    const item = attempt.items[0];
    if (!item) {
      return NextResponse.json({ error: "That question is not part of this attempt." }, { status: 400 });
    }
    if (optionId && !item.question.options.some((o) => o.id === optionId)) {
      return NextResponse.json({ error: "That option does not belong to this question." }, { status: 400 });
    }

    await prisma.assessmentAttemptItem.update({ where: { id: item.id }, data: { selectedOptionId: optionId } });
    return NextResponse.json({ message: "Answer saved." });
  } catch (error) {
    console.error("Error saving tutor assessment answer:", error);
    return NextResponse.json({ error: "An unexpected error occurred. Please try again." }, { status: 500 });
  }
}
