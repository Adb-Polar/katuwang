import { createHash } from "node:crypto";
import type { GradeLevel, Prisma, ReportViolationType, TopicRequestStatus } from "@prisma/client";
import { gradeNumber } from "../src/lib/gradeLevels";

/**
 * Pure generator for `pnpm seed:simulate`: a Katuwang that has been in use for about six
 * months. Same input, same rows. No database access here; prisma/seedSimulatedHistory.ts
 * reads the catalog and question bank, reserves IDs and writes the rows.
 */

export const SIM_REVISION = "sim-history-v1";
export const SIM_EMAIL_DOMAIN = "sim.katuwang.test";
export const SIM_PASSWORD = "Katuwang_007";

export const SIM_SCALE = { tutors: 30, learners: 150, classes: 120, topicRequests: 80, reports: 12 } as const;
const HISTORY_DAYS = 182;
const FUTURE_DAYS = 21;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export type SimCatalogTopic = { subject: string; topic: string; gradeLevels: GradeLevel[] };
export type SimBankQuestion = { id: string; subject: string; topic: string; options: { id: string; isCorrect: boolean }[] };

export type SimInput = {
  now: Date;
  topics: SimCatalogTopic[];
  bank: SimBankQuestion[];
  adminId: string;
  passwordHash: string;
  /** First free counter value for each sequence, reserved by the caller. */
  idStart: { tutor: number; learner: number; classCode: number };
};

export type SimRows = {
  users: Prisma.UserCreateManyInput[];
  tutorProfiles: Prisma.TutorProfileCreateManyInput[];
  assessmentAttempts: Prisma.AssessmentAttemptCreateManyInput[];
  assessmentAttemptItems: Prisma.AssessmentAttemptItemCreateManyInput[];
  topicCertifications: Prisma.TopicCertificationCreateManyInput[];
  classes: Prisma.TutorClassCreateManyInput[];
  classTopics: Prisma.ClassTopicCreateManyInput[];
  classSessions: Prisma.ClassSessionCreateManyInput[];
  enrollments: Prisma.ClassEnrollmentCreateManyInput[];
  sessionTests: Prisma.SessionTestCreateManyInput[];
  sessionTestQuestions: Prisma.SessionTestQuestionCreateManyInput[];
  sessionTestAttempts: Prisma.SessionTestAttemptCreateManyInput[];
  sessionTestAttemptItems: Prisma.SessionTestAttemptItemCreateManyInput[];
  topicRequests: Prisma.TopicRequestCreateManyInput[];
  topicRequestTopics: Prisma.TopicRequestTopicCreateManyInput[];
  topicRequestSlots: Prisma.TopicRequestSlotCreateManyInput[];
  topicRequestHistory: Prisma.TopicRequestHistoryCreateManyInput[];
  reports: Prisma.ReportCreateManyInput[];
  reportViolations: Prisma.ReportViolationCreateManyInput[];
  notifications: Prisma.NotificationCreateManyInput[];
};

export const simEmail = (kind: "tutor" | "learner", n: number) => `sim.${kind}.${String(n).padStart(3, "0")}@${SIM_EMAIL_DOMAIN}`;
export const isSimEmail = (email: string) => email.endsWith(`@${SIM_EMAIL_DOMAIN}`);
const simId = (kind: string, key: string | number) =>
  "c" + createHash("sha256").update(`${SIM_REVISION}\0${kind}\0${key}`).digest("hex").slice(0, 24);
const pad4 = (n: number) => String(n).padStart(4, "0");

/** mulberry32: small, fast, seedable. */
function makeRng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)];
  const chance = (p: number) => next() < p;
  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  /** A time in [from, to], weighted toward `to`, so later months are busier. */
  const growthTime = (from: number, to: number) => new Date(from + (to - from) * Math.pow(next(), 0.7));
  const between = (from: number, to: number) => new Date(from + (to - from) * next());
  return { next, int, pick, chance, shuffle, growthTime, between };
}

const FIRST_NAMES = ["Andrea", "Bea", "Carlo", "Daniela", "Enzo", "Francine", "Gabriel", "Hannah", "Isaac", "Janelle", "Kyle", "Lorraine", "Marco", "Nicole", "Oliver", "Patricia", "Quinn", "Rafael", "Samantha", "Tristan", "Ulysses", "Vanessa", "Wesley", "Ysabel", "Zoe", "Aldrin", "Bianca", "Christian", "Diane", "Elijah", "Faith", "Gian", "Irish", "Jericho", "Kristine", "Lance", "Mikaela", "Nathan", "Princess", "Renz", "Shaira", "Timothy", "Venice", "Xyrus", "Yna", "Zandro"];
const LAST_NAMES = ["Aquino", "Bautista", "Castillo", "Dela Cruz", "Espiritu", "Flores", "Garcia", "Hernandez", "Ignacio", "Jimenez", "Lopez", "Manalo", "Navarro", "Ocampo", "Pascual", "Quiambao", "Ramos", "Santos", "Tolentino", "Urbano", "Villanueva", "Yap", "Zamora", "Bernardo", "Cabrera", "Domingo", "Evangelista", "Fajardo", "Gonzales", "Lim", "Mercado", "Reyes", "Salazar", "Torres"];
const SECTIONS = ["Sampaguita", "Narra", "Mabini", "Rizal", "Bonifacio", "Luna", "Molave", "Ilang-Ilang", "Dagohoy", "Silang"];
const BUILDINGS = ["Main Building", "Science Building", "JHS Building", "SHS Building", "Library"];
const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"] as const;
const LEARNER_GRADES: GradeLevel[] = ["GRADE_7", "GRADE_8", "GRADE_9", "GRADE_10", "GRADE_11", "GRADE_12"];
const TUTOR_GRADES: GradeLevel[] = ["GRADE_9", "GRADE_10", "GRADE_11", "GRADE_11", "GRADE_12", "GRADE_12"];
const TUTOR_REPORT_TYPES: ReportViolationType[] = ["NO_SHOW_OR_ABSENCE", "UNPROFESSIONAL_CONDUCT", "OFF_TOPIC_SESSIONS", "MISLEADING_CLASS_INFO", "SCHEDULE_ABUSE"];
const LEARNER_REPORT_TYPES: ReportViolationType[] = ["DISRUPTIVE_BEHAVIOR", "REPEATED_ABSENCE"];

type SimUser = { id: string; anonymousId: string; grade: GradeLevel; createdAt: Date; active: boolean };
type SimTutor = SimUser & { suspended: boolean; profileId: string; certs: { subject: string; topic: string; certifiedAt: Date; gradeLevels: GradeLevel[] }[] };
type SimClass = {
  id: string; tutor: SimTutor; subject: string; topic: string; grade: GradeLevel; createdAt: Date;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED"; completedAt: Date | null; maxStudents: number;
  sessions: { id: string; start: Date; end: Date; completed: boolean }[];
};

/** Build the whole simulated history. */
export function generateSimulatedHistory(input: SimInput): SimRows {
  const rng = makeRng(20261216);
  const now = input.now.getTime();
  const windowStart = now - HISTORY_DAYS * DAY;
  const rows: SimRows = {
    users: [], tutorProfiles: [], assessmentAttempts: [], assessmentAttemptItems: [], topicCertifications: [],
    classes: [], classTopics: [], classSessions: [], enrollments: [], sessionTests: [], sessionTestQuestions: [],
    sessionTestAttempts: [], sessionTestAttemptItems: [], topicRequests: [], topicRequestTopics: [],
    topicRequestSlots: [], topicRequestHistory: [], reports: [], reportViolations: [], notifications: [],
  };

  const bankByTopic = new Map<string, SimBankQuestion[]>();
  for (const q of input.bank) {
    const key = JSON.stringify([q.subject, q.topic]);
    bankByTopic.set(key, [...(bankByTopic.get(key) ?? []), q]);
  }
  const bankFor = (subject: string, topic: string) => bankByTopic.get(JSON.stringify([subject, topic])) ?? [];
  const notify = (userId: string, type: string, message: string, link: string, at: Date) => {
    if (at.getTime() > now) return;
    const read = now - at.getTime() > 2 * DAY && rng.chance(0.7);
    rows.notifications.push({
      id: simId("notification", rows.notifications.length), userId, type, message, link, createdAt: at,
      readAt: read ? new Date(Math.min(now, at.getTime() + rng.int(10, 48 * 60) * MINUTE)) : null,
    });
  };
  const personName = () => ({ firstName: rng.pick(FIRST_NAMES), lastName: rng.pick(LAST_NAMES) });

  // Users. The last few of each role are not ACTIVE, so the admin queues have something in them.
  const tutors: SimTutor[] = [];
  for (let i = 0; i < SIM_SCALE.tutors; i++) {
    const n = i + 1;
    const status = i >= SIM_SCALE.tutors - 3 ? (i === SIM_SCALE.tutors - 1 ? "SUSPENDED" : "PENDING") : "ACTIVE";
    // The first tutors are the founding cohort; the rest join over the following months.
    const createdAt = status === "PENDING" ? rng.between(now - 5 * DAY, now - HOUR)
      : i < 12 ? rng.between(windowStart, windowStart + 14 * DAY) : rng.between(windowStart + 14 * DAY, now - 40 * DAY);
    const grade = rng.pick(TUTOR_GRADES);
    const user: SimTutor = { id: simId("user", simEmail("tutor", n)), anonymousId: `TUT-${pad4(input.idStart.tutor + i)}`, grade, createdAt, active: status !== "PENDING", suspended: status === "SUSPENDED", profileId: simId("profile", n), certs: [] };
    tutors.push(user);
    rows.users.push({
      id: user.id, anonymousId: user.anonymousId, ...personName(), email: simEmail("tutor", n), password: input.passwordHash,
      role: "STUDENT_TUTOR", gradeLevel: grade, section: rng.pick(SECTIONS), consentGiven: true, status,
      statusReason: status === "SUSPENDED" ? "Missed three scheduled sessions without notice." : null,
      statusUpdatedAt: status === "SUSPENDED" ? new Date(now - 6 * DAY) : null,
      statusExpiresAt: status === "SUSPENDED" ? new Date(now + 8 * DAY) : null,
      emailVerifiedAt: new Date(createdAt.getTime() + 10 * MINUTE), createdAt, updatedAt: createdAt,
    });
    rows.tutorProfiles.push({ id: user.profileId, userId: user.id });
  }

  const learners: SimUser[] = [];
  for (let i = 0; i < SIM_SCALE.learners; i++) {
    const n = i + 1;
    const status = i >= SIM_SCALE.learners - 3 ? (i === SIM_SCALE.learners - 1 ? "DECLINED" : "PENDING") : "ACTIVE";
    const createdAt = status === "ACTIVE" ? rng.growthTime(windowStart, now - 2 * DAY) : rng.between(now - 4 * DAY, now - HOUR);
    const grade = LEARNER_GRADES[i % LEARNER_GRADES.length];
    const user: SimUser = { id: simId("user", simEmail("learner", n)), anonymousId: `STU-${pad4(input.idStart.learner + i)}`, grade, createdAt, active: status === "ACTIVE" };
    learners.push(user);
    rows.users.push({
      id: user.id, anonymousId: user.anonymousId, ...personName(), email: simEmail("learner", n), password: input.passwordHash,
      role: "STUDENT_LEARNER", gradeLevel: grade, section: rng.pick(SECTIONS), consentGiven: true, status,
      statusReason: status === "DECLINED" ? "The school could not confirm this student's enrollment." : null,
      statusUpdatedAt: status === "DECLINED" ? new Date(now - DAY) : null,
      emailVerifiedAt: new Date(createdAt.getTime() + 10 * MINUTE), createdAt, updatedAt: createdAt,
    });
  }

  // Certifications: topics a tutor may teach are those open to a grade at or below the tutor's own.
  const teachable = (tutor: SimTutor) => input.topics.filter((t) => t.gradeLevels.some((g) => gradeNumber(g) <= gradeNumber(tutor.grade)));
  for (const tutor of tutors) {
    const options = rng.shuffle(teachable(tutor)).sort((a, b) => Number(bankFor(b.subject, b.topic).length >= 10) - Number(bankFor(a.subject, a.topic).length >= 10));
    const certified = tutor.active ? options.slice(0, rng.int(2, 5)) : [];
    for (const [index, topic] of certified.entries()) {
      const certifiedAt = new Date(Math.min(now - 20 * DAY, tutor.createdAt.getTime() + rng.int(1, 5) * DAY + index * rng.int(0, 20) * DAY));
      const certId = simId("cert", `${tutor.profileId}/${topic.subject}/${topic.topic}`);
      const pool = bankFor(topic.subject, topic.topic);
      let qualifyingAttemptId: string | null = null;
      if (pool.length >= 10) {
        const failedFirst = rng.chance(0.25);
        for (let attemptNo = 1; attemptNo <= (failedFirst ? 2 : 1); attemptNo++) {
          const passed = attemptNo === (failedFirst ? 2 : 1);
          const submittedAt = new Date(certifiedAt.getTime() - (passed ? 0 : 2 * DAY));
          const id = simId("qattempt", `${certId}/${attemptNo}`);
          const questions = rng.shuffle(pool).slice(0, 10);
          const correctCount = passed ? rng.int(8, 10) : rng.int(4, 7);
          const correctAt = new Set(rng.shuffle(questions.map((_, i) => i)).slice(0, correctCount));
          rows.assessmentAttempts.push({
            id, tutorProfileId: tutor.profileId, subject: topic.subject, topic: topic.topic, attemptNo,
            status: passed ? "PASSED" : "FAILED", certificationEligible: true, questionCount: questions.length,
            correctCount, scorePercent: correctCount * 10, passPercent: 80, timeLimitMinutes: 15,
            startedAt: new Date(submittedAt.getTime() - rng.int(6, 14) * MINUTE), submittedAt,
          });
          questions.forEach((q, position) => {
            const option = answerOption(q, correctAt.has(position), rng.next);
            rows.assessmentAttemptItems.push({ id: simId("qitem", `${id}/${position}`), attemptId: id, questionId: q.id, position, selectedOptionId: option.id, isCorrect: option.isCorrect });
          });
          if (passed) qualifyingAttemptId = id;
        }
      }
      rows.topicCertifications.push({
        id: certId, tutorProfileId: tutor.profileId, subject: topic.subject, topic: topic.topic, status: "CERTIFIED",
        requestedAt: new Date(certifiedAt.getTime() - 20 * MINUTE), certifiedAt, reviewedAt: certifiedAt,
        approvalMethod: qualifyingAttemptId ? "ASSESSMENT" : "MANUAL", qualifyingAttemptId,
        approvalEvidence: qualifyingAttemptId ? null : "Approved by an administrator from the tutor's subject grades.",
      });
      tutor.certs.push({ subject: topic.subject, topic: topic.topic, certifiedAt, gradeLevels: topic.gradeLevels });
    }
    // A few open or turned-down applications for the review queue.
    const extra = options[certified.length];
    if (extra && rng.chance(tutor.active ? 0.3 : 1)) {
      const rejected = tutor.active && rng.chance(0.4);
      const requestedAt = rejected ? rng.between(tutor.createdAt.getTime(), now - 3 * DAY) : rng.between(Math.max(tutor.createdAt.getTime(), now - 6 * DAY), now - HOUR);
      rows.topicCertifications.push({
        id: simId("cert", `${tutor.profileId}/${extra.subject}/${extra.topic}`), tutorProfileId: tutor.profileId,
        subject: extra.subject, topic: extra.topic, status: rejected ? "REJECTED" : "PENDING", requestedAt,
        reviewedAt: rejected ? new Date(requestedAt.getTime() + DAY) : null,
        reviewNote: rejected ? "Please retake the qualification quiz after reviewing this topic." : null,
      });
    }
  }

  // Classes, sessions and enrollments.
  const teachingTutors = tutors.filter((t) => t.certs.length > 0 && !t.suspended);
  const classes: SimClass[] = [];
  const enrollmentCount = new Map<string, number>();
  const enrolledAtOf = new Map<string, number>();
  for (let tries = 0; classes.length < SIM_SCALE.classes && teachingTutors.length && tries < SIM_SCALE.classes * 20; tries++) {
    const i = classes.length;
    // Pick the date first, then a tutor who was already certified to teach by then.
    const firstStart = startOfSlot(rng.growthTime(windowStart + 21 * DAY, now + FUTURE_DAYS * DAY), rng.int);
    const ready = teachingTutors.flatMap((t) => t.certs.filter((c) => c.certifiedAt.getTime() < firstStart.getTime() - 4 * DAY).map((cert) => ({ tutor: t, cert })));
    if (!ready.length) continue;
    const { tutor, cert } = rng.pick(ready);
    const grade = rng.pick(cert.gradeLevels.filter((g) => gradeNumber(g) <= gradeNumber(tutor.grade)));
    const sessionCount = rng.int(1, 4);
    const duration = rng.pick([60, 60, 90]);
    const id = simId("class", i);
    const sessions = Array.from({ length: sessionCount }, (_, s) => {
      const start = new Date(firstStart.getTime() + s * 7 * DAY);
      const end = new Date(start.getTime() + duration * MINUTE);
      return { id: simId("session", `${id}/${s}`), start, end, completed: end.getTime() < now };
    });
    const lastEnd = sessions[sessions.length - 1].end.getTime();
    const cancelled = rng.chance(0.05);
    const status: SimClass["status"] = cancelled ? "CANCELLED" : lastEnd < now ? "COMPLETED" : "SCHEDULED";
    const createdAt = new Date(Math.min(now - HOUR, Math.max(cert.certifiedAt.getTime() + HOUR, firstStart.getTime() - rng.int(3, 14) * DAY)));
    const completedAt = status === "COMPLETED" ? new Date(Math.min(now, lastEnd + rng.int(1, 30) * HOUR)) : null;
    const cls: SimClass = { id, tutor, subject: cert.subject, topic: cert.topic, grade, createdAt, status, completedAt, maxStudents: rng.int(3, 10), sessions };
    classes.push(cls);
    const online = rng.chance(0.45);
    rows.classes.push({
      id, code: `C-${pad4(input.idStart.classCode + i)}`, tutorProfileId: tutor.profileId, subject: cls.subject, gradeLevel: grade,
      description: `Peer tutoring on ${cls.topic}: worked examples, practice problems and time for questions.`,
      maxStudents: cls.maxStudents, building: online ? null : rng.pick(BUILDINGS), room: online ? null : `Room ${rng.int(101, 315)}`,
      meetingLink: online ? `https://meet.google.com/sim-${id.slice(1, 5)}-${id.slice(5, 8)}` : null,
      published: true, status, completedAt, createdAt, updatedAt: completedAt ?? createdAt,
    });
    rows.classTopics.push({ id: simId("classtopic", id), classId: id, topic: cls.topic });
    for (const s of sessions) {
      rows.classSessions.push({
        id: s.id, classId: id, topic: cls.topic, scheduledAt: s.start, duration,
        status: cancelled ? "CANCELLED" : s.completed ? "COMPLETED" : "SCHEDULED", createdAt, updatedAt: s.completed ? s.end : createdAt,
      });
    }

    // Learners of this grade who had an account before the class started; the least-enrolled go first.
    const eligible = rng.shuffle(learners.filter((l) => l.active && l.grade === grade && l.createdAt.getTime() < firstStart.getTime() - DAY))
      .sort((a, b) => (enrollmentCount.get(a.id) ?? 0) - (enrollmentCount.get(b.id) ?? 0));
    const target = Math.min(eligible.length, rng.int(Math.ceil(cls.maxStudents * 0.4), cls.maxStudents));
    for (const learner of eligible.slice(0, target)) {
      const from = Math.max(learner.createdAt.getTime(), createdAt.getTime());
      const to = Math.min(now, firstStart.getTime() - HOUR);
      if (from >= to) continue;
      const enrolledAt = rng.between(from, to);
      const withdrawn = rng.chance(0.05);
      rows.enrollments.push({
        id: simId("enrollment", `${id}/${learner.id}`), classId: id, learnerId: learner.id, enrolledAt,
        withdrawnAt: withdrawn ? rng.between(enrolledAt.getTime(), to) : null,
      });
      enrolledAtOf.set(`${id}/${learner.id}`, enrolledAt.getTime());
      enrollmentCount.set(learner.id, (enrollmentCount.get(learner.id) ?? 0) + 1);
      notify(tutor.id, "CLASS_ENROLLMENT_NEW", `Learner ${learner.anonymousId} enrolled in your ${cls.topic} class.`, `/tutor/classes/${id}`, enrolledAt);
    }
  }
  const rosterOf = (cls: SimClass) => rows.enrollments.filter((e) => e.classId === cls.id && !e.withdrawnAt).map((e) => learners.find((l) => l.id === e.learnerId)!);

  // Pre/post tests on past sessions, and the notifications a learner would have seen.
  for (const cls of classes) {
    const roster = rosterOf(cls);
    const pool = bankFor(cls.subject, cls.topic);
    for (const session of cls.sessions) {
      if (cls.status === "CANCELLED" || !session.completed || pool.length < 5 || !rng.chance(0.7)) continue;
      const testId = simId("test", session.id);
      const publishedAt = new Date(session.start.getTime() - rng.int(1, 3) * DAY);
      const closedAt = new Date(Math.min(now, session.end.getTime() + 2 * DAY));
      const questions = rng.shuffle(pool).slice(0, rng.int(5, Math.min(10, pool.length)));
      rows.sessionTests.push({
        id: testId, sessionId: session.id, title: `${cls.topic}: pre- and post-test`, timeLimitMinutes: 15,
        instructions: "Answer the pre-test before the session. The post-test opens when the session ends.",
        status: closedAt.getTime() < now ? "CLOSED" : "PUBLISHED", publishedAt, pretestClosedAt: session.start,
        posttestOpenedAt: session.end, closedAt: closedAt.getTime() < now ? closedAt : null, createdAt: publishedAt, updatedAt: closedAt,
      });
      questions.forEach((q, position) => rows.sessionTestQuestions.push({ id: simId("testq", `${testId}/${position}`), sessionTestId: testId, questionId: q.id, position: position + 1 }));
      for (const learner of roster) {
        notify(learner.id, "SESSION_PRETEST_OPEN", `The pre-test for ${cls.topic} is open.`, `/learner/classes/${cls.id}/sessions/${session.id}/test/pre`, publishedAt);
        notify(learner.id, "SESSION_POSTTEST_OPEN", `The post-test for ${cls.topic} is open.`, `/learner/classes/${cls.id}/sessions/${session.id}/test/post`, session.end);
        const ability = 0.3 + rng.next() * 0.4;
        const attempts: ["PRE" | "POST", number, number, number][] = [];
        const enrolledAt = enrolledAtOf.get(`${cls.id}/${learner.id}`) ?? 0;
        if (rng.chance(0.9)) attempts.push(["PRE", ability, Math.max(publishedAt.getTime(), enrolledAt), session.start.getTime() - 15 * MINUTE]);
        if (rng.chance(0.85)) attempts.push(["POST", Math.min(0.97, ability + 0.12 + rng.next() * 0.15), session.end.getTime(), closedAt.getTime() - HOUR]);
        for (const [kind, p, from, to] of attempts) {
          if (from >= to) continue;
          const attemptId = simId("testattempt", `${testId}/${learner.id}/${kind}`);
          const startedAt = rng.between(from, to);
          const correct = questions.map(() => rng.chance(p));
          const correctCount = correct.filter(Boolean).length;
          rows.sessionTestAttempts.push({
            id: attemptId, sessionTestId: testId, learnerId: learner.id, kind, status: "SUBMITTED", totalQuestions: questions.length,
            correctCount, scorePercent: Math.round((correctCount / questions.length) * 100), timeLimitMinutes: 15,
            startedAt, submittedAt: new Date(startedAt.getTime() + rng.int(4, 14) * MINUTE),
          });
          questions.forEach((q, position) => {
            const option = answerOption(q, correct[position], rng.next);
            rows.sessionTestAttemptItems.push({ id: simId("testitem", `${attemptId}/${position}`), attemptId, questionId: q.id, position: position + 1, selectedOptionId: option.id, isCorrect: option.isCorrect });
          });
        }
      }
    }
  }

  // Topic requests: some became classes (ACCEPTED → ENROLLED → FULFILLED), the rest were left open,
  // expired or cancelled. Learners on request-linked classes get the TOPIC_REQUEST_* notifications.
  const requestLearners = new Map<string, string>();
  const snapshot = (r: Prisma.TopicRequestCreateManyInput, topics: string[], slots: { day: string; startTime: string; endTime: string }[]) => ({
    id: r.id, learnerId: r.learnerId, subject: r.subject, gradeLevel: r.gradeLevel, note: r.note ?? null, status: r.status,
    fulfilledClassId: r.fulfilledClassId ?? null, directedTutorProfileId: r.directedTutorProfileId ?? null,
    createdAt: r.createdAt, lastSubmittedAt: r.lastSubmittedAt, expiresAt: r.expiresAt, topics, slots,
  });
  const addRequest = (n: number, learner: SimUser, subject: string, topics: string[], createdAt: Date, status: TopicRequestStatus, cls: SimClass | null, directedTutor: SimTutor | null) => {
    const id = simId("request", n);
    const hour = rng.int(14, 17);
    const slots = [{ day: DAYS[(createdAt.getUTCDay() + rng.int(1, 5)) % 7], startTime: `${hour}:00`, endTime: `${hour + 1}:30` }];
    const request: Prisma.TopicRequestCreateManyInput = {
      id, learnerId: learner.id, subject, gradeLevel: learner.grade, status, createdAt, updatedAt: createdAt, lastSubmittedAt: createdAt,
      expiresAt: new Date(createdAt.getTime() + 72 * HOUR), fulfilledClassId: cls?.id ?? null, directedTutorProfileId: directedTutor?.profileId ?? null,
      note: rng.chance(0.5) ? "I get lost on the word problems. Practice examples would help." : null,
    };
    rows.topicRequests.push(request);
    topics.forEach((topic) => rows.topicRequestTopics.push({ id: simId("requesttopic", `${id}/${topic}`), requestId: id, topic }));
    slots.forEach((slot, i) => rows.topicRequestSlots.push({ id: simId("requestslot", `${id}/${i}`), requestId: id, ...slot }));
    const open = snapshot({ ...request, status: "OPEN", fulfilledClassId: null }, topics, slots);
    rows.topicRequestHistory.push({ id: simId("requesthistory", `${id}/0`), requestId: id, actorId: learner.id, eventType: "CREATED", createdAt, after: toJson(open) });
    if (status !== "OPEN") {
      const changedAt = cls ? cls.createdAt : new Date(Math.min(now, createdAt.getTime() + rng.int(2, 60) * HOUR));
      const actorId = cls ? cls.tutor.id : learner.id;
      rows.topicRequestHistory.push({ id: simId("requesthistory", `${id}/1`), requestId: id, actorId, eventType: "STATUS_CHANGED", createdAt: changedAt, before: toJson(open), after: toJson(snapshot(request, topics, slots)) });
      request.updatedAt = cls?.completedAt ?? changedAt;
    }
    if (cls) {
      requestLearners.set(`${cls.id}/${learner.id}`, id);
      notify(learner.id, "TOPIC_REQUEST_ACCEPTED", `A tutor opened a ${cls.topic} class for your request.`, `/learner/requests/${id}`, cls.createdAt);
      if (status === "FULFILLED" && cls.completedAt) notify(learner.id, "TOPIC_REQUEST_FULFILLED", `Your ${cls.topic} class is complete.`, `/learner/requests/${id}`, cls.completedAt);
    }
  };
  let requestNo = 0;
  for (const cls of rng.shuffle(classes.filter((c) => c.status !== "CANCELLED"))) {
    if (requestNo >= Math.round(SIM_SCALE.topicRequests * 0.45)) break;
    const learner = rosterOf(cls).find((l) => l.createdAt.getTime() < cls.createdAt.getTime() - 4 * HOUR);
    if (!learner) continue;
    const createdAt = rng.between(Math.max(learner.createdAt.getTime(), cls.createdAt.getTime() - 60 * HOUR), cls.createdAt.getTime() - 2 * HOUR);
    addRequest(requestNo++, learner, cls.subject, [cls.topic], createdAt, cls.status === "COMPLETED" ? "FULFILLED" : "ENROLLED", cls, rng.chance(0.3) ? cls.tutor : null);
  }
  const activeLearners = learners.filter((l) => l.active);
  while (requestNo < SIM_SCALE.topicRequests && activeLearners.length) {
    const learner = rng.pick(activeLearners);
    const topics = input.topics.filter((t) => t.gradeLevels.includes(learner.grade));
    if (!topics.length) { requestNo++; continue; }
    const first = rng.pick(topics);
    const second = rng.chance(0.3) ? topics.find((t) => t.subject === first.subject && t.topic !== first.topic) : undefined;
    const recent = rng.chance(0.3);
    const createdAt = recent ? rng.between(Math.max(learner.createdAt.getTime(), now - 60 * HOUR), now - HOUR) : rng.growthTime(learner.createdAt.getTime(), now - 4 * DAY);
    const status: TopicRequestStatus = recent || rng.chance(0.55) ? "OPEN" : "CANCELLED";
    addRequest(requestNo++, learner, first.subject, [first.topic, ...(second ? [second.topic] : [])], createdAt, status, null, null);
  }

  // Class-completed and class-cancelled notices for learners who joined from the class list.
  for (const cls of classes) {
    for (const learner of rosterOf(cls)) {
      if (requestLearners.has(`${cls.id}/${learner.id}`)) continue;
      if (cls.status === "COMPLETED" && cls.completedAt) notify(learner.id, "CLASS_COMPLETED", `Your ${cls.topic} class is complete.`, `/learner/classes/${cls.id}`, cls.completedAt);
      if (cls.status === "CANCELLED") notify(learner.id, "CLASS_CANCELLED", `Your ${cls.topic} class was cancelled.`, `/learner/classes/${cls.id}`, new Date(Math.min(now, cls.sessions[0].start.getTime() - DAY)));
    }
  }

  // Reports: mostly learners reporting tutors or classes, a few tutors reporting learners.
  const pastClasses = classes.filter((c) => c.sessions[0].end.getTime() < now - DAY && rosterOf(c).length > 0);
  for (let i = 0; i < SIM_SCALE.reports && pastClasses.length; i++) {
    const cls = rng.pick(pastClasses);
    const roster = rosterOf(cls);
    const learner = rng.pick(roster);
    const kind = i % 4 === 3 ? "LEARNER" : rng.pick(["TUTOR", "CLASS"] as const);
    const createdAt = rng.between(cls.sessions[0].end.getTime(), Math.min(now - HOUR, cls.sessions[0].end.getTime() + 10 * DAY));
    const status = i < 3 ? "PENDING" : rng.chance(0.6) ? "RESOLVED" : "DISMISSED";
    const id = simId("report", i);
    const reviewedAt = status === "PENDING" ? null : new Date(Math.min(now, createdAt.getTime() + rng.int(4, 72) * HOUR));
    const reporterId = kind === "LEARNER" ? cls.tutor.id : learner.id;
    rows.reports.push({
      id, reporterId, targetType: kind, createdAt, status, reviewedAt, reviewedById: reviewedAt ? input.adminId : null,
      reportedTutorProfileId: kind === "LEARNER" ? null : cls.tutor.profileId,
      reportedLearnerId: kind === "LEARNER" ? learner.id : null,
      classId: kind === "TUTOR" ? null : cls.id,
      details: kind === "LEARNER" ? "Kept leaving the call and did not answer when called on." : "The session started 30 minutes late and ended early.",
      resolutionNote: status === "RESOLVED" ? "Talked with the student involved and gave a warning." : status === "DISMISSED" ? "Not enough to act on. The schedule change was announced." : null,
    });
    const types = rng.shuffle(kind === "LEARNER" ? LEARNER_REPORT_TYPES : TUTOR_REPORT_TYPES).slice(0, rng.int(1, 2));
    types.forEach((type) => rows.reportViolations.push({ id: simId("violation", `${id}/${type}`), reportId: id, type }));
    if (reviewedAt) {
      const link = kind === "LEARNER" ? `/tutor/reports?id=${id}` : `/learner/reports?id=${id}`;
      notify(reporterId, "REPORT_REVIEWED", `An administrator reviewed your report (${status.toLowerCase()}).`, link, reviewedAt);
    }
  }

  return rows;
}

/** A learner's or tutor's chosen option: the correct one, or a wrong one at random. */
function answerOption(q: SimBankQuestion, correct: boolean, next: () => number) {
  const choices = q.options.filter((o) => o.isCorrect === correct);
  const fallback = q.options[0];
  return choices.length ? choices[Math.floor(next() * choices.length)] : fallback;
}

/** After-school slot: 3–5 pm Manila (07:00–09:00 UTC), on the hour. */
function startOfSlot(day: Date, int: (min: number, max: number) => number) {
  const d = new Date(day);
  d.setUTCHours(int(7, 9), 0, 0, 0);
  return d;
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

/** Row counts, for the dry run and the summary. */
export function countRows(rows: SimRows): Record<keyof SimRows, number> {
  return Object.fromEntries(Object.entries(rows).map(([key, list]) => [key, list.length])) as Record<keyof SimRows, number>;
}
