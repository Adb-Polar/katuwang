import { Prisma, GradeLevel } from "@prisma/client";
import { isStudentEligibleForClass } from "@/lib/gradeLevels";

/** The shared grade policy imposes no implicit discovery restriction. */
export function gradeEligibilityWhere(studentGrade: GradeLevel | string): Prisma.TutorClassWhereInput {
  return isStudentEligibleForClass(studentGrade) ? {} : { id: "__none__" };
}

/**
 * Classes a learner may see: every SCHEDULED + published class from an ACTIVE
 * tutor with at least one upcoming SCHEDULED session and no session that has
 * started, plus any class the learner is already enrolled in.
 * Shared by the class browser (`GET /api/classes`) and the matcher so the two
 * never drift apart.
 */
export function browsableOrEnrolledWhere(
  learnerId: string,
  learnerGrade?: GradeLevel | string | null
): Prisma.TutorClassWhereInput {
  const schedWhere: Prisma.TutorClassWhereInput = {
    status: "SCHEDULED",
    published: true,
    sessions: enrollmentSessionsWhere(),
    ...ACTIVE_TUTOR_WHERE,
    ...(learnerGrade ? gradeEligibilityWhere(learnerGrade) : {}),
  };

  return {
    OR: [
      schedWhere,
      { enrollments: { some: { learnerId, withdrawnAt: null } } },
    ],
  };
}

/** A suspended or banned tutor's classes stay out of browse and matching until they are reinstated. */
const ACTIVE_TUTOR_WHERE: Prisma.TutorClassWhereInput = { tutorProfile: { user: { status: "ACTIVE" } } };

/** Enrollment closes at the earliest session start, regardless of session status. */
function enrollmentSessionsWhere(): NonNullable<Prisma.TutorClassWhereInput["sessions"]> {
  const now = new Date();
  return {
    some: { status: "SCHEDULED", scheduledAt: { gt: now } },
    none: { scheduledAt: { lte: now } },
  };
}

export function hasClassStarted(sessions: { scheduledAt: Date | string }[], now = Date.now()): boolean {
  return sessions.some((session) => new Date(session.scheduledAt).getTime() <= now);
}

/** The "Browse" tab: enrollable classes the learner is NOT already in. */
export function browseClassesWhere(learnerId: string, learnerGrade?: GradeLevel | string | null): Prisma.TutorClassWhereInput {
  const base: Prisma.TutorClassWhereInput = {
    status: "SCHEDULED",
    published: true,
    sessions: enrollmentSessionsWhere(),
    enrollments: { none: { learnerId, withdrawnAt: null } },
    ...ACTIVE_TUTOR_WHERE,
  };

  return { ...base, ...(learnerGrade ? gradeEligibilityWhere(learnerGrade) : {}) };
}

/** The "My Classes" tab: every class the learner is enrolled in, any status. */
export function myClassesWhere(learnerId: string): Prisma.TutorClassWhereInput {
  return { enrollments: { some: { learnerId, withdrawnAt: null } } };
}

/** Include shape for a learner-facing class listing (anonymized tutor, own enrollment only). */
export function learnerClassInclude(learnerId: string) {
  return {
    topics: true,
    sessions: { orderBy: { scheduledAt: "asc" as const } },
    tutorProfile: {
      select: {
        id: true,
        user: { select: { id: true, anonymousId: true, image: true, firstName: true, lastName: true, section: true } },
        topicCertifications: {
          where: { status: "CERTIFIED" as const },
          select: { subject: true, topic: true },
        },
      },
    },
    _count: { select: { enrollments: { where: { withdrawnAt: null } } } },
    enrollments: { where: { learnerId, withdrawnAt: null }, select: { id: true } },
  } satisfies Prisma.TutorClassInclude;
}

type LearnerClassRow = Prisma.TutorClassGetPayload<{ include: ReturnType<typeof learnerClassInclude> }>;

/**
 * Flattens a class row into the anonymized DTO the learner UI consumes.
 *
 * `showRealNames` mirrors the `showTutorRealNames` platform setting: when true the
 * tutor's real name + section are included alongside the anonymised ID, otherwise
 * only `id` + `anonymousId` are exposed (double-blind default).
 */
export function toLearnerClassDTO(klass: LearnerClassRow, showRealNames = false) {
  const { tutorProfile, topics, ...rest } = klass;
  const { id, anonymousId, image, firstName, lastName, section } = tutorProfile.user;
  return {
    ...rest,
    topics: topics.map((t) => t.topic),
    verifiedTopics: tutorProfile.topicCertifications
      .filter((cert) => cert.subject === rest.subject)
      .map((cert) => cert.topic),
    tutor: {
      id,
      anonymousId,
      image,
      ...(showRealNames ? { name: `${firstName} ${lastName}`.trim(), section } : {}),
    },
  };
}
