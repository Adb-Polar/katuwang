import { catalogFailureResponse } from "@/lib/catalogError";
import { NextRequest, NextResponse } from "next/server";
import { getActiveServerSession } from "@/lib/serverSession";
import { prisma } from "@/lib/prisma";
import { reinstateExpiredClasses } from "@/lib/moderation";
import { browsableOrEnrolledWhere, learnerClassInclude, toLearnerClassDTO } from "@/lib/classQueries";
import { getSetting } from "@/lib/settings";
import { matchCriteriaSchema } from "@/lib/validations/match";

import { subjectExists, topicExists } from "@/lib/subjects";
import { rankMatches, ClassForMatching } from "@/lib/matching";
import { firstSessionClash, learnerEnrolledSessions } from "@/lib/classSessions";

const MAX_RESULTS = 20;

// ─── POST: Rank browsable classes against a learner's criteria ────────────────
export async function POST(req: NextRequest) {
  try {
    const session = await getActiveServerSession();

    if (!session || session.user.role !== "STUDENT_LEARNER") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    if (!(await getSetting("matchingEnabled"))) {
      return NextResponse.json({ error: "Matching is currently unavailable." }, { status: 403 });
    }

    const body = await req.json();
    const result = matchCriteriaSchema.safeParse(body);

    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || "Invalid inputs.";
      return NextResponse.json({ error: errorMsg, fieldErrors: result.error.issues.map(({ path, message }) => ({ path, message })) }, { status: 400 });
    }

    const { subject, topics, gradeLevel, preferredSlots, classFormat } = result.data;

    if (!(await subjectExists(subject, { gradeLevel }))) {
      return NextResponse.json({ error: "Invalid subject." }, { status: 400 });
    }
    const topicChecks = await Promise.all(topics.map((t) => topicExists(subject, t, { gradeLevel })));
    if (topicChecks.some((ok) => !ok)) {
      return NextResponse.json(
        { error: `One or more topics are not valid for ${subject}.` },
        { status: 400 }
      );
    }

    await reinstateExpiredClasses();

    const learnerGrade =
      session.user.gradeLevel ??
      (await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { gradeLevel: true },
      }))?.gradeLevel ??
      null;

    const [rows, showRealNames, enrolledSessions] = await Promise.all([
      prisma.tutorClass.findMany({
        where: { ...browsableOrEnrolledWhere(session.user.id, learnerGrade), subject: subject },
        include: learnerClassInclude(session.user.id),
        orderBy: { createdAt: "desc" },
      }),
      getSetting("showTutorRealNames"),
      learnerEnrolledSessions(session.user.id),
    ]);

    const dtos = rows.map((r) => toLearnerClassDTO(r, showRealNames));

    const forMatching: (ClassForMatching & { dto: ReturnType<typeof toLearnerClassDTO> })[] = dtos
      // Don't recommend a class the learner is already in, or one enrollment would
      // reject because it overlaps a class they're already in.
      .filter((c) => c.enrollments.length === 0 && !firstSessionClash(c.sessions, enrolledSessions))
      .map((c) => ({
        id: c.id,
        subject: c.subject,
        gradeLevel: c.gradeLevel,
        topics: c.topics,
        verifiedTopics: c.verifiedTopics,
        sessions: c.sessions,
        maxStudents: c.maxStudents,
        enrollmentCount: c._count.enrollments,
        status: c.status,
        published: c.published,
        dto: c,
      }));

    const matches = rankMatches({ subject, topics, gradeLevel, preferredSlots, classFormat }, forMatching)
      .slice(0, MAX_RESULTS)
      .map((m) => ({ class: m.class.dto, score: m.score, reasons: m.reasons }));

    return NextResponse.json({ matches });
  } catch (error) {
    const catalogFailure = catalogFailureResponse(error);
    if (catalogFailure) return catalogFailure;
    console.error("Error matching classes:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
