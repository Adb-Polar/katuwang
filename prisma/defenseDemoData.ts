// Builds every row of the defense demo (see docs/guides/defense-demo.md) without touching the
// database, so the data can be unit-tested. prisma/seedDefenseDemo.ts writes the rows.
//
// All past times are placed before the earlier of "now" and the defense time, and all future
// times after the defense time, so the seed can run a few days before the defense.
import { createHash } from "node:crypto";
import type { GradeLevel, Prisma, ReportViolationType, Role } from "@prisma/client";
import { AUDIT_ACTIONS, AUDIT_TARGET_TYPES } from "../src/lib/auditLog";
import type { NotificationType } from "../src/lib/notifications";
import { DEMO_BANK, DEMO_TUTOR_QUESTIONS, demoOptions } from "./defenseDemoQuestions";

export const DEMO_REVISION = "defense-demo-v2";
export const DEMO_EMAIL_DOMAIN = "demo.katuwang.test";
export const DEMO_SUBJECT = "SSHS_CHEMISTRY_3";
export const DEMO_SUBJECT_NAME = "Chemistry 3";
/** The topic the demo tutor has no certification for, so the qualification quiz can be taken live. */
export const LIVE_QUIZ_TOPIC = "Buffer Systems";
/** Accounts made by the first version of this seed; removed on --reset and --remove. */
export const LEGACY_DEMO_EMAILS = ["defense.tutor@katuwang.test", "defense.learner@katuwang.test"];
export const MAX_DAYS_AHEAD = 5;

export const demoEmail = (local: string) => `${local}@${DEMO_EMAIL_DOMAIN}`;
export const isDemoEmail = (email: string) => email.endsWith(`@${DEMO_EMAIL_DOMAIN}`);
const hash = (kind: string, key: string) => createHash("sha256").update(`${DEMO_REVISION}\0${kind}\0${key}`).digest("hex");
const demoId = (kind: string, key: string) => "d" + hash(kind, key).slice(0, 24);

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MANILA_OFFSET = 8 * HOUR;

// ─── Cast ────────────────────────────────────────────────────────────────────

type PersonKey = "admin" | "admin2" | "tutor" | "tutor2" | "learner" | "learner2" | "learner3" | "learner4" | "pending";
type Person = {
  key: PersonKey; local: string; firstName: string; lastName: string; role: Role; grade: GradeLevel; section: string;
  pending?: boolean; main?: boolean; joinedDaysAgo: number;
};

export const DEMO_PEOPLE: Person[] = [
  { key: "admin", local: "demo.admin", firstName: "Andrea", lastName: "Villanueva", role: "SUPER_ADMIN", grade: "GRADE_12", section: "ADMIN", main: true, joinedDaysAgo: 120 },
  { key: "admin2", local: "demo.admin2", firstName: "Marco", lastName: "Reyes", role: "ADMIN", grade: "GRADE_12", section: "ADMIN", joinedDaysAgo: 110 },
  { key: "tutor", local: "demo.tutor", firstName: "Paolo", lastName: "Mendoza", role: "STUDENT_TUTOR", grade: "GRADE_12", section: "Rizal", main: true, joinedDaysAgo: 90 },
  { key: "tutor2", local: "demo.tutor2", firstName: "Bea", lastName: "Santiago", role: "STUDENT_TUTOR", grade: "GRADE_12", section: "Mabini", joinedDaysAgo: 85 },
  { key: "learner", local: "demo.learner", firstName: "Jasmine", lastName: "Cruz", role: "STUDENT_LEARNER", grade: "GRADE_12", section: "Bonifacio", main: true, joinedDaysAgo: 80 },
  { key: "learner2", local: "demo.learner2", firstName: "Miguel", lastName: "Torres", role: "STUDENT_LEARNER", grade: "GRADE_11", section: "Luna", joinedDaysAgo: 75 },
  { key: "learner3", local: "demo.learner3", firstName: "Kyla", lastName: "Ramos", role: "STUDENT_LEARNER", grade: "GRADE_11", section: "Luna", joinedDaysAgo: 70 },
  { key: "learner4", local: "demo.learner4", firstName: "Enzo", lastName: "Garcia", role: "STUDENT_LEARNER", grade: "GRADE_11", section: "Aguinaldo", joinedDaysAgo: 65 },
  { key: "pending", local: "demo.pending", firstName: "Lance", lastName: "Aquino", role: "STUDENT_LEARNER", grade: "GRADE_11", section: "Aguinaldo", pending: true, joinedDaysAgo: 0 },
];

export const CLASS_KEYS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"] as const;
type ClassKey = (typeof CLASS_KEYS)[number];

/** How many anonymous IDs and class codes the caller must reserve before building. */
export const DEMO_ID_COUNTS = {
  admins: DEMO_PEOPLE.filter((p) => p.role === "ADMIN" || p.role === "SUPER_ADMIN").length,
  tutors: DEMO_PEOPLE.filter((p) => p.role === "STUDENT_TUTOR").length,
  learners: DEMO_PEOPLE.filter((p) => p.role === "STUDENT_LEARNER").length,
  classCodes: CLASS_KEYS.length,
};

export type DemoIds = { admins: string[]; tutors: string[]; learners: string[]; classCodes: string[] };
export type DemoInput = { now: Date; defenseAt: Date; passwordHash: string; ids: DemoIds };

/** A certificate row without its PDF; the writer renders the PDF from these fields. */
export type DemoCertificate = Omit<Prisma.CompletionCertificateCreateManyInput, "pdf"> & {
  learnerName: string; tutorName: string; subjectName: string; classCode: string; completedAt: Date; issuedAt: Date;
};

export type DemoRows = {
  users: Prisma.UserCreateManyInput[];
  tutorProfiles: Prisma.TutorProfileCreateManyInput[];
  questions: Prisma.AssessmentQuestionCreateManyInput[];
  options: Prisma.AssessmentOptionCreateManyInput[];
  assessmentAttempts: Prisma.AssessmentAttemptCreateManyInput[];
  assessmentAttemptItems: Prisma.AssessmentAttemptItemCreateManyInput[];
  topicCertifications: Prisma.TopicCertificationCreateManyInput[];
  questionRequests: Prisma.QuestionRequestCreateManyInput[];
  classes: Prisma.TutorClassCreateManyInput[];
  classTopics: Prisma.ClassTopicCreateManyInput[];
  classSessions: Prisma.ClassSessionCreateManyInput[];
  enrollments: Prisma.ClassEnrollmentCreateManyInput[];
  sessionTests: Prisma.SessionTestCreateManyInput[];
  sessionTestQuestions: Prisma.SessionTestQuestionCreateManyInput[];
  sessionTestAttempts: Prisma.SessionTestAttemptCreateManyInput[];
  sessionTestAttemptItems: Prisma.SessionTestAttemptItemCreateManyInput[];
  certificates: DemoCertificate[];
  classAppeals: Prisma.ClassAppealCreateManyInput[];
  classRecommendations: Prisma.ClassRecommendationCreateManyInput[];
  topicRequests: Prisma.TopicRequestCreateManyInput[];
  topicRequestTopics: Prisma.TopicRequestTopicCreateManyInput[];
  topicRequestSlots: Prisma.TopicRequestSlotCreateManyInput[];
  topicRequestHistory: Prisma.TopicRequestHistoryCreateManyInput[];
  reports: Prisma.ReportCreateManyInput[];
  reportViolations: Prisma.ReportViolationCreateManyInput[];
  gradeChangeRequests: Prisma.GradeLevelChangeRequestCreateManyInput[];
  contactMessages: Prisma.ContactMessageCreateManyInput[];
  chatbotMisses: Prisma.ChatbotMissCreateManyInput[];
  auditLogs: Prisma.AuditLogCreateManyInput[];
  notifications: Prisma.NotificationCreateManyInput[];
};

/** Parses --defense-at. The defense may be up to MAX_DAYS_AHEAD days away, never in the past. */
export function resolveDefenseAt(now: Date, raw?: string): Date {
  if (!raw) return now;
  const at = new Date(raw);
  if (Number.isNaN(at.getTime())) throw new Error(`--defense-at "${raw}" is not a date. Use an ISO time such as 2027-01-15T09:00+08:00.`);
  if (at.getTime() < now.getTime() - HOUR) throw new Error("--defense-at is in the past. Leave it out to plan the demo around now.");
  if (at.getTime() > now.getTime() + MAX_DAYS_AHEAD * DAY) {
    throw new Error(`--defense-at is more than ${MAX_DAYS_AHEAD} days away. "This week" panels use the real clock, so seed closer to the defense.`);
  }
  return at;
}

/** Midnight in Asia/Manila on the day of `t`, as a UTC instant. */
function manilaMidnight(t: number) {
  return Math.floor((t + MANILA_OFFSET) / DAY) * DAY - MANILA_OFFSET;
}

export function buildDefenseDemo(input: DemoInput): DemoRows {
  const rows: DemoRows = {
    users: [], tutorProfiles: [], questions: [], options: [], assessmentAttempts: [], assessmentAttemptItems: [],
    topicCertifications: [], questionRequests: [], classes: [], classTopics: [], classSessions: [], enrollments: [],
    sessionTests: [], sessionTestQuestions: [], sessionTestAttempts: [], sessionTestAttemptItems: [], certificates: [],
    classAppeals: [], classRecommendations: [], topicRequests: [], topicRequestTopics: [], topicRequestSlots: [],
    topicRequestHistory: [], reports: [], reportViolations: [], gradeChangeRequests: [], contactMessages: [],
    chatbotMisses: [], auditLogs: [], notifications: [],
  };
  for (const [kind, count] of Object.entries(DEMO_ID_COUNTS)) {
    if (input.ids[kind as keyof DemoIds].length !== count) throw new Error(`Expected ${count} reserved ${kind}.`);
  }

  const pastBase = manilaMidnight(Math.min(input.now.getTime(), input.defenseAt.getTime()));
  const futureBase = manilaMidnight(input.defenseAt.getTime());
  /** `days` days before today (Manila), at the given Manila clock time. Always before now. */
  const past = (days: number, hour = 9, minute = 0) => new Date(pastBase - days * DAY + hour * HOUR + minute * MINUTE);
  /** `days` days after the defense day (Manila), at the given Manila clock time. Always after the defense. */
  const future = (days: number, hour = 9, minute = 0) => new Date(futureBase + days * DAY + hour * HOUR + minute * MINUTE);
  /** A few hours before the earlier of now and the defense time. */
  const hoursAgo = (hours: number) => new Date(Math.min(input.now.getTime(), input.defenseAt.getTime()) - hours * HOUR);
  const openRequestExpiry = new Date(input.defenseAt.getTime() + 2 * DAY);

  // ─── Users ─────────────────────────────────────────────────────────────────
  const userId: Record<PersonKey, string> = {} as Record<PersonKey, string>;
  const person: Record<PersonKey, Person> = {} as Record<PersonKey, Person>;
  const counters = { admins: 0, tutors: 0, learners: 0 };
  for (const p of DEMO_PEOPLE) {
    const pool = p.role === "STUDENT_TUTOR" ? "tutors" : p.role === "STUDENT_LEARNER" ? "learners" : "admins";
    const anonymousId = input.ids[pool][counters[pool]++];
    const id = demoId("user", p.local);
    userId[p.key] = id;
    person[p.key] = p;
    const joined = p.pending ? hoursAgo(20) : past(p.joinedDaysAgo, 8);
    const isStudent = p.role === "STUDENT_TUTOR" || p.role === "STUDENT_LEARNER";
    rows.users.push({
      id, anonymousId, firstName: p.firstName, lastName: p.lastName, email: demoEmail(p.local), password: input.passwordHash,
      role: p.role, gradeLevel: p.grade, section: p.section, consentGiven: true,
      status: p.pending ? "PENDING" : "ACTIVE", emailVerifiedAt: joined, createdAt: joined,
      studentIdNumber: isStudent ? `2026-${p.grade.slice(6).padStart(2, "0")}-${hash("lrn", p.local).slice(0, 4).toUpperCase()}` : null,
      adviserTeacherName: isStudent ? "Ms. Lorna Dizon" : null,
      contactInfo: isStudent ? `Messenger: ${p.local}` : null,
      recoveryEmail: p.main ? demoEmail(`${p.local}.recovery`) : null,
      recoveryEmailVerifiedAt: p.main ? past(p.joinedDaysAgo - 1, 8) : null,
    });
  }
  const fullName = (key: PersonKey) => `${person[key].firstName} ${person[key].lastName}`;
  const profileId = { tutor: demoId("profile", "tutor"), tutor2: demoId("profile", "tutor2") };
  rows.tutorProfiles.push({ id: profileId.tutor, userId: userId.tutor }, { id: profileId.tutor2, userId: userId.tutor2 });

  // ─── Questions ─────────────────────────────────────────────────────────────
  type Q = { id: string; options: { id: string; isCorrect: boolean }[] };
  const bank: Record<string, Q[]> = {};
  const qualifiedAt = past(70, 10);
  const addQuestion = (key: string, topic: string, question: (typeof DEMO_TUTOR_QUESTIONS)[number]["question"], index: number, tutorOwned: boolean): Q => {
    const id = demoId("question", key);
    rows.questions.push({
      id, subject: DEMO_SUBJECT, topic, prompt: question.prompt, explanation: question.correct,
      createdAt: past(75, 10), active: true,
      ...(tutorOwned
        ? { origin: "TUTOR" as const, createdById: userId.tutor, ownerTutorProfileId: profileId.tutor, reviewStatus: "UNREVIEWED" as const }
        : {
            origin: "BANK" as const, createdById: userId.admin, reviewStatus: "APPROVED" as const,
            qualificationApprovalMethod: "ADMIN_APPROVAL" as const, qualificationReviewedAt: qualifiedAt, qualificationReviewerId: userId.admin,
            qualificationCompetency: `${DEMO_SUBJECT_NAME}: ${topic}`,
            qualificationEvidence: "Checked against the DepEd Chemistry 3 curriculum guide.",
          }),
    });
    const options = demoOptions(question, index).map((o) => ({ ...o, id: demoId("option", `${id}/${o.position}`), questionId: id }));
    rows.options.push(...options);
    return { id, options: options.map(({ id: optionId, isCorrect }) => ({ id: optionId, isCorrect })) };
  };
  for (const [topic, questions] of Object.entries(DEMO_BANK)) {
    bank[topic] = questions.map((q, i) => addQuestion(`${topic}/${i}`, topic, q, i, false));
  }
  const tutorQuestions = DEMO_TUTOR_QUESTIONS.map(({ topic, question }, i) => addQuestion(`tutor/${i}`, topic, question, i + 1, true));
  for (const topic of Object.keys(DEMO_BANK)) {
    rows.auditLogs.push({
      id: demoId("audit", `qualify/${topic}`), adminId: userId.admin, action: AUDIT_ACTIONS.QUESTION_ASSESSMENT_ADMIN_APPROVED,
      targetType: AUDIT_TARGET_TYPES.QUESTION, targetId: bank[topic][0].id, createdAt: qualifiedAt,
      reason: `Approved the ${topic} questions for qualification quizzes.`,
    });
  }
  const choose = (q: Q, correct: boolean) => (correct ? q.options.find((o) => o.isCorrect)! : q.options.find((o) => !o.isCorrect)!);
  const score = (flags: boolean[]) => ({ correctCount: flags.filter(Boolean).length, scorePercent: Math.round((flags.filter(Boolean).length / flags.length) * 100) });

  // ─── Tutor qualification attempts and certifications ───────────────────────
  const addQuizAttempt = (topic: string, attemptNo: number, flags: boolean[], startedAt: Date) => {
    const id = demoId("qattempt", `${topic}/${attemptNo}`);
    const { correctCount, scorePercent } = score(flags);
    rows.assessmentAttempts.push({
      id, tutorProfileId: profileId.tutor, subject: DEMO_SUBJECT, topic, attemptNo, status: scorePercent >= 80 ? "PASSED" : "FAILED",
      certificationEligible: true, questionCount: flags.length, correctCount, scorePercent, passPercent: 80,
      startedAt, submittedAt: new Date(startedAt.getTime() + 9 * MINUTE), timeLimitMinutes: 15,
    });
    bank[topic].forEach((q, i) => rows.assessmentAttemptItems.push({
      id: demoId("qitem", `${id}/${i}`), attemptId: id, questionId: q.id, position: i, selectedOptionId: choose(q, flags[i]).id, isCorrect: flags[i],
    }));
    return id;
  };
  const ceAttempt = addQuizAttempt("Chemical Equilibrium", 1, [true, true, true, true, true], past(60, 19));
  const abAttempt = addQuizAttempt("Acid-Base Titrations", 1, [true, true, false, true, true], past(50, 19));
  addQuizAttempt("Galvanic Cells", 1, [true, false, true, false, true], past(6, 20));
  const galvanicPassed = addQuizAttempt("Galvanic Cells", 2, [true, true, true, false, true], past(2, 20));

  const cert = (owner: "tutor" | "tutor2", topic: string, data: Partial<Prisma.TopicCertificationCreateManyInput>) => {
    const id = demoId("cert", `${owner}/${topic}`);
    rows.topicCertifications.push({ id, tutorProfileId: profileId[owner], subject: DEMO_SUBJECT, topic, ...data });
    return id;
  };
  const ceCert = cert("tutor", "Chemical Equilibrium", { status: "CERTIFIED", approvalMethod: "ASSESSMENT", qualifyingAttemptId: ceAttempt, requestedAt: past(60, 20), certifiedAt: past(59, 10), reviewedAt: past(59, 10) });
  const abCert = cert("tutor", "Acid-Base Titrations", { status: "CERTIFIED", approvalMethod: "ASSESSMENT", qualifyingAttemptId: abAttempt, requestedAt: past(50, 20), certifiedAt: past(49, 10), reviewedAt: past(49, 10) });
  const redoxEvidence = "Endorsement from the Grade 11 Chemistry teacher and a final grade of 96 in General Chemistry 2.";
  const redoxCert = cert("tutor", "Redox Reactions", { status: "CERTIFIED", approvalMethod: "MANUAL", approvalEvidence: redoxEvidence, requestedAt: past(49, 15), certifiedAt: past(48, 10), reviewedAt: past(48, 10) });
  cert("tutor", "Galvanic Cells", { status: "PENDING", qualifyingAttemptId: galvanicPassed, requestedAt: past(2, 20, 10), reviewNote: "Passed assessment (80%) — awaiting admin confirmation." });
  const electrolysisNote = "The uploaded certificate is for a different subject. Take the Electrolysis quiz once its question bank is ready.";
  const electrolysisCert = cert("tutor", "Electrolysis", { status: "REJECTED", requestedAt: past(20, 15), reviewedAt: past(18, 10), reviewNote: electrolysisNote });
  const tutor2Topics = ["Separation of Mixtures", "Electrochemical Potentials", "Electrolysis", "Strength and Concentration of Acids and Bases"];
  for (const topic of tutor2Topics) {
    cert("tutor2", topic, { status: "CERTIFIED", approvalMethod: "MANUAL", approvalEvidence: "School science fair winner; endorsed by the Chemistry department head.", requestedAt: past(70, 15), certifiedAt: past(69, 10), reviewedAt: past(69, 10) });
  }
  rows.auditLogs.push(
    { id: demoId("audit", "cert/ce"), adminId: userId.admin, action: AUDIT_ACTIONS.CERTIFICATION_APPROVED, targetType: AUDIT_TARGET_TYPES.CERTIFICATION, targetId: ceCert, createdAt: past(59, 10), reason: "Passed the Chemical Equilibrium quiz (100%)." },
    { id: demoId("audit", "cert/ab"), adminId: userId.admin, action: AUDIT_ACTIONS.CERTIFICATION_APPROVED, targetType: AUDIT_TARGET_TYPES.CERTIFICATION, targetId: abCert, createdAt: past(49, 10), reason: "Passed the Acid-Base Titrations quiz (80%)." },
    { id: demoId("audit", "cert/redox"), adminId: userId.admin, action: AUDIT_ACTIONS.CERTIFICATION_MANUAL_APPROVED, targetType: AUDIT_TARGET_TYPES.CERTIFICATION, targetId: redoxCert, createdAt: past(48, 10), reason: redoxEvidence },
    { id: demoId("audit", "cert/electrolysis"), adminId: userId.admin2, action: AUDIT_ACTIONS.CERTIFICATION_REJECTED, targetType: AUDIT_TARGET_TYPES.CERTIFICATION, targetId: electrolysisCert, createdAt: past(18, 10), reason: electrolysisNote },
  );

  // Question requests: topics where the tutor wants more quiz questions.
  const questionRequest = (topic: string, data: Partial<Prisma.QuestionRequestCreateManyInput>) => {
    const id = demoId("qrequest", topic);
    rows.questionRequests.push({ id, tutorProfileId: profileId.tutor, subject: DEMO_SUBJECT, topic, ...data });
    return id;
  };
  const openQuestionRequest = questionRequest("Instrumental Analysis (Colorimetry)", { status: "OPEN", note: "I'd like to get verified for colorimetry, but the quiz has no questions yet.", createdAt: past(1, 18) });
  const resolvedQuestionRequest = questionRequest("Applications of Electrochemistry", { status: "RESOLVED", note: "Please add questions for this topic.", createdAt: past(12, 18), resolvedById: userId.admin, resolvedAt: past(9, 10), resolutionNote: "Added six questions. They are waiting for qualification review." });
  const dismissedQuestionRequest = questionRequest("Electrochemical Potentials", { status: "DISMISSED", note: "More questions, please.", createdAt: past(16, 18), resolvedById: userId.admin2, resolvedAt: past(15, 10), resolutionNote: "This topic already has enough questions in the bank." });
  rows.auditLogs.push(
    { id: demoId("audit", "qrequest/resolved"), adminId: userId.admin, action: AUDIT_ACTIONS.QUESTION_REQUEST_RESOLVED, targetType: AUDIT_TARGET_TYPES.QUESTION_REQUEST, targetId: resolvedQuestionRequest, createdAt: past(9, 10), reason: "Added six questions." },
    { id: demoId("audit", "qrequest/dismissed"), adminId: userId.admin2, action: AUDIT_ACTIONS.QUESTION_REQUEST_RESOLVED, targetType: AUDIT_TARGET_TYPES.QUESTION_REQUEST, targetId: dismissedQuestionRequest, createdAt: past(15, 10), reason: "Dismissed: the topic already has enough questions." },
  );

  // ─── Classes, sessions, enrollments ────────────────────────────────────────
  const classId = {} as Record<ClassKey, string>;
  const classCode = {} as Record<ClassKey, string>;
  const classCreatedAt = {} as Record<ClassKey, Date>;
  type ClassSpec = Partial<Prisma.TutorClassCreateManyInput> & { owner: "tutor" | "tutor2"; topics: string[]; createdAt: Date };
  const addClass = (key: ClassKey, { owner, topics, ...data }: ClassSpec) => {
    classId[key] = demoId("class", key);
    classCreatedAt[key] = data.createdAt;
    classCode[key] = input.ids.classCodes[CLASS_KEYS.indexOf(key)];
    rows.classes.push({
      id: classId[key], code: classCode[key], tutorProfileId: profileId[owner], subject: DEMO_SUBJECT, gradeLevel: "GRADE_12",
      maxStudents: 5, building: "Main Building", room: "Science Lab 2", ...data,
    });
    topics.forEach((topic) => rows.classTopics.push({ id: demoId("classtopic", `${key}/${topic}`), classId: classId[key], topic }));
  };
  const sessionId: Record<string, string> = {};
  const addSession = (key: ClassKey, n: number, topic: string, scheduledAt: Date, status: "SCHEDULED" | "COMPLETED" | "CANCELLED") => {
    const id = demoId("session", `${key}/${n}`);
    sessionId[`${key}${n}`] = id;
    rows.classSessions.push({ id, classId: classId[key], topic, scheduledAt, duration: 60, status, createdAt: classCreatedAt[key] });
    return id;
  };
  const enroll = (key: ClassKey, learner: PersonKey, enrolledAt: Date, withdrawnAt?: Date) =>
    rows.enrollments.push({ id: demoId("enrollment", `${key}/${learner}`), classId: classId[key], learnerId: userId[learner], enrolledAt, withdrawnAt: withdrawnAt ?? null });

  // A: completed class with paired pre/post results from four learners and certificates.
  addClass("A", {
    owner: "tutor", topics: ["Chemical Equilibrium", "Redox Reactions"], status: "COMPLETED", completedAt: past(14, 16), createdAt: past(35, 10),
    description: "Two sessions on Le Chatelier's principle and redox balancing, with a pre- and post-test.",
  });
  addSession("A", 1, "Chemical Equilibrium", past(21, 15), "COMPLETED");
  addSession("A", 2, "Redox Reactions", past(14, 15), "COMPLETED");
  (["learner", "learner2", "learner3", "learner4"] as const).forEach((l, i) => enroll("A", l, past(30 - i, 19)));

  // B: in progress. Session 1 done with the post-test open; session 2's pre-test is open; session 3 has a draft test.
  addClass("B", {
    owner: "tutor", topics: ["Acid-Base Titrations", "Chemical Equilibrium"], status: "SCHEDULED", createdAt: past(10, 10),
    description: "Titration curves and indicators, then an equilibrium review before the quarterly exam.", meetingLink: "https://meet.google.com/demo-katuwang-b",
  });
  addSession("B", 1, "Acid-Base Titrations", past(3, 15), "COMPLETED");
  addSession("B", 2, "Chemical Equilibrium", future(2, 16), "SCHEDULED");
  addSession("B", 3, "Acid-Base Titrations", future(9, 16), "SCHEDULED");
  enroll("B", "learner", past(9, 19));
  enroll("B", "learner2", past(8, 19));
  enroll("B", "learner3", past(8, 20));
  enroll("B", "learner4", past(7, 19), past(5, 18));

  // C: its only session is over, so the tutor can press Finish Class live.
  addClass("C", { owner: "tutor", topics: ["Redox Reactions"], status: "SCHEDULED", createdAt: past(12, 10), description: "One session on balancing redox equations by the half-reaction method." });
  addSession("C", 1, "Redox Reactions", past(1, 15), "COMPLETED");
  enroll("C", "learner", past(10, 19));
  enroll("C", "learner4", past(9, 19));

  // D: an unpublished draft.
  addClass("D", { owner: "tutor", topics: ["Redox Reactions"], status: "SCHEDULED", published: false, createdAt: past(2, 10), description: "Draft: oxidation numbers refresher." });
  addSession("D", 1, "Redox Reactions", future(12, 15), "SCHEDULED");

  // E: cancelled by the tutor.
  addClass("E", { owner: "tutor", topics: ["Acid-Base Titrations"], status: "CANCELLED", createdAt: past(8, 10), updatedAt: past(4, 12), description: "Weekend titration lab practice." });
  addSession("E", 1, "Acid-Base Titrations", future(5, 10), "CANCELLED");
  enroll("E", "learner", past(6, 19));

  // F: suspended after a report, with an appeal waiting for the admin.
  const suspendReason = "The class description listed a personal phone number, which breaks the anonymity rules.";
  addClass("F", {
    owner: "tutor", topics: ["Chemical Equilibrium"], status: "SUSPENDED", suspendedReason: suspendReason, suspendedUntil: future(10, 0), createdAt: past(9, 10),
    description: "Equilibrium problem-solving clinic.",
  });
  addSession("F", 1, "Chemical Equilibrium", future(7, 10), "SCHEDULED");
  enroll("F", "learner3", past(5, 19));

  // G: banned, with a rejected appeal.
  const banReason = "Sessions were repeatedly used for off-topic content after two warnings.";
  addClass("G", { owner: "tutor", topics: ["Redox Reactions"], status: "BANNED", suspendedReason: banReason, createdAt: past(45, 10), description: "Redox practice set." });
  addSession("G", 1, "Redox Reactions", past(40, 15), "CANCELLED");

  // H and I: demo.tutor2's open classes, for Browse, Match and enrolling live. Every session is in the future.
  addClass("H", { owner: "tutor2", topics: ["Separation of Mixtures"], status: "SCHEDULED", maxStudents: 6, createdAt: past(3, 10), description: "Filtration, distillation and chromatography, with a short lab demo.", building: null, room: null, meetingLink: "https://meet.google.com/demo-katuwang-h" });
  addSession("H", 1, "Separation of Mixtures", future(4, 15), "SCHEDULED");
  addSession("H", 2, "Separation of Mixtures", future(11, 15), "SCHEDULED");
  enroll("H", "learner3", past(2, 19));
  addClass("I", { owner: "tutor2", topics: ["Electrochemical Potentials", "Electrolysis"], status: "SCHEDULED", createdAt: past(2, 11), description: "Standard reduction potentials, then electrolysis of molten and aqueous salts." });
  addSession("I", 1, "Electrochemical Potentials", future(6, 15), "SCHEDULED");
  addSession("I", 2, "Electrolysis", future(13, 15), "SCHEDULED");

  // J: demo.tutor2's past class that the main learner finished.
  addClass("J", { owner: "tutor2", topics: ["Strength and Concentration of Acids and Bases"], status: "COMPLETED", completedAt: past(38, 16), createdAt: past(55, 10), description: "Strong vs. weak acids and pH calculations." });
  addSession("J", 1, "Strength and Concentration of Acids and Bases", past(45, 15), "COMPLETED");
  addSession("J", 2, "Strength and Concentration of Acids and Bases", past(38, 15), "COMPLETED");
  enroll("J", "learner", past(50, 19));
  enroll("J", "learner2", past(50, 20));

  // ─── Session tests and attempts ────────────────────────────────────────────
  const addTest = (sessionKey: string, title: string, questions: Q[], data: Partial<Prisma.SessionTestCreateManyInput>) => {
    const id = demoId("test", sessionKey);
    rows.sessionTests.push({ id, sessionId: sessionId[sessionKey], title, instructions: "Answer every question. The pre-test runs before the session; the post-test opens after it.", timeLimitMinutes: 20, ...data });
    questions.forEach((q, i) => rows.sessionTestQuestions.push({ id: demoId("testq", `${id}/${i}`), sessionTestId: id, questionId: q.id, position: i + 1 }));
    return id;
  };
  const addTestAttempt = (testId: string, questions: Q[], learner: PersonKey, kind: "PRE" | "POST", flags: boolean[], startedAt: Date) => {
    const id = demoId("tattempt", `${testId}/${learner}/${kind}`);
    rows.sessionTestAttempts.push({
      id, sessionTestId: testId, learnerId: userId[learner], kind, status: "SUBMITTED", totalQuestions: questions.length, ...score(flags),
      startedAt, submittedAt: new Date(startedAt.getTime() + 11 * MINUTE), timeLimitMinutes: 20,
    });
    questions.forEach((q, i) => rows.sessionTestAttemptItems.push({
      id: demoId("titem", `${id}/${i}`), attemptId: id, questionId: q.id, position: i + 1, selectedOptionId: choose(q, flags[i]).id, isCorrect: flags[i],
    }));
  };
  const T = true, F = false;

  const ceQuestions = bank["Chemical Equilibrium"];
  const testA = addTest("A1", "Chemical Equilibrium pre- and post-test", ceQuestions, {
    status: "CLOSED", publishedAt: past(23, 10), pretestClosedAt: past(21, 15), posttestOpenedAt: past(21, 16), closedAt: past(20, 16),
  });
  const pairedA: [PersonKey, boolean[], boolean[]][] = [
    ["learner", [F, T, F, T, F], [T, T, T, T, F]],
    ["learner2", [F, F, T, F, F], [T, T, T, F, T]],
    ["learner3", [T, F, F, T, F], [T, F, T, T, F]],
    ["learner4", [F, T, F, F, F], [T, T, T, T, T]],
  ];
  pairedA.forEach(([learner, pre, post], i) => {
    addTestAttempt(testA, ceQuestions, learner, "PRE", pre, past(22, 19, i * 10));
    addTestAttempt(testA, ceQuestions, learner, "POST", post, past(21, 16, 10 + i * 10));
  });

  const abQuestions = bank["Acid-Base Titrations"];
  const testB1 = addTest("B1", "Acid-Base Titrations pre- and post-test", abQuestions, {
    status: "PUBLISHED", publishedAt: past(5, 10), pretestClosedAt: past(3, 15), posttestOpenedAt: past(3, 16),
  });
  addTestAttempt(testB1, abQuestions, "learner", "PRE", [T, F, F, T, F], past(4, 19));
  addTestAttempt(testB1, abQuestions, "learner2", "PRE", [T, T, F, T, F], past(4, 20));
  addTestAttempt(testB1, abQuestions, "learner2", "POST", [T, T, T, T, F], past(3, 17));
  addTestAttempt(testB1, abQuestions, "learner3", "PRE", [F, T, F, F, F], past(4, 21));
  addTest("B2", "Chemical Equilibrium review pre- and post-test", ceQuestions, { status: "PUBLISHED", publishedAt: past(1, 10) });
  addTest("B3", "Titration practice (draft)", [...abQuestions.slice(0, 3), ...tutorQuestions], { status: "DRAFT" });

  // ─── Certificates ──────────────────────────────────────────────────────────
  const addCertificate = (key: ClassKey, learner: PersonKey, tutor: PersonKey, completedAt: Date, failed = false) => {
    const sentAt = new Date(completedAt.getTime() + 5 * MINUTE);
    rows.certificates.push({
      id: demoId("certificate", `${key}/${learner}`), certificateNumber: `KTW-${hash("certno", `${key}/${learner}`).slice(0, 32).toUpperCase()}`,
      learnerId: userId[learner], tutorId: userId[tutor], classId: classId[key], learnerName: fullName(learner), tutorName: fullName(tutor),
      subjectName: DEMO_SUBJECT_NAME, classCode: classCode[key], completedAt, issuedAt: completedAt,
      ...(failed
        ? { emailStatus: "FAILED" as const, attempts: 5, nextAttemptAt: null, lastError: "550 Mailbox unavailable: the recipient address does not exist." }
        : { emailStatus: "SENT" as const, attempts: 1, emailSentAt: sentAt, nextAttemptAt: null }),
    });
  };
  (["learner", "learner2", "learner3", "learner4"] as const).forEach((l) => addCertificate("A", l, "tutor", past(14, 16), l === "learner4"));
  addCertificate("J", "learner", "tutor2", past(38, 16));
  addCertificate("J", "learner2", "tutor2", past(38, 16));

  // ─── Appeals and admin recommendations ─────────────────────────────────────
  const appealF = demoId("appeal", "F");
  const appealG = demoId("appeal", "G");
  const appealGNote = "The off-topic sessions are confirmed by three reports, so the ban stays.";
  rows.classAppeals.push(
    { id: appealF, classId: classId.F, tutorProfileId: profileId.tutor, reason: "I removed the phone number from the description. It was my school's office line, not my own number.", status: "PENDING", createdAt: past(2, 17) },
    { id: appealG, classId: classId.G, tutorProfileId: profileId.tutor, reason: "The topics were related to redox in daily life. Please review the session notes.", status: "REJECTED", createdAt: past(39, 17), reviewedById: userId.admin2, reviewedAt: past(36, 10), reviewNote: appealGNote },
  );
  rows.classRecommendations.push({ id: demoId("recommendation", "H"), classId: classId.H, learnerId: userId.learner, adminId: userId.admin, note: "This class covers separation techniques, which you asked about in your Chemistry 3 request.", createdAt: past(1, 11) });
  rows.auditLogs.push(
    { id: demoId("audit", "class/F"), adminId: userId.admin, action: AUDIT_ACTIONS.CLASS_STATUS_CHANGE, targetType: AUDIT_TARGET_TYPES.CLASS, targetId: classId.F, createdAt: past(3, 11), reason: `Suspended: ${suspendReason}` },
    { id: demoId("audit", "class/G"), adminId: userId.admin2, action: AUDIT_ACTIONS.CLASS_STATUS_CHANGE, targetType: AUDIT_TARGET_TYPES.CLASS, targetId: classId.G, createdAt: past(41, 11), reason: `Banned: ${banReason}` },
    { id: demoId("audit", "appeal/G"), adminId: userId.admin2, action: AUDIT_ACTIONS.CLASS_APPEAL_REJECTED, targetType: AUDIT_TARGET_TYPES.CLASS_APPEAL, targetId: appealG, createdAt: past(36, 10), reason: appealGNote },
  );

  // ─── Topic requests ────────────────────────────────────────────────────────
  type RequestSpec = {
    key: string; learner: PersonKey; topics: string[]; createdAt: Date; status: "OPEN" | "ACCEPTED" | "ENROLLED" | "FULFILLED" | "CANCELLED";
    expiresAt?: Date; fulfilledClass?: ClassKey; directed?: boolean; note?: string; changedBy?: PersonKey; changedAt?: Date;
    slot: { day: string; startTime: string; endTime: string };
  };
  const requestId: Record<string, string> = {};
  const addRequest = (spec: RequestSpec) => {
    const id = demoId("request", spec.key);
    requestId[spec.key] = id;
    const base = {
      id, learnerId: userId[spec.learner], subject: DEMO_SUBJECT, gradeLevel: person[spec.learner].grade, note: spec.note ?? null,
      directedTutorProfileId: spec.directed ? profileId.tutor : null, createdAt: spec.createdAt, lastSubmittedAt: spec.createdAt,
      expiresAt: spec.expiresAt ?? new Date(spec.createdAt.getTime() + 72 * HOUR),
    };
    const final = { ...base, status: spec.status, fulfilledClassId: spec.fulfilledClass ? classId[spec.fulfilledClass] : null };
    rows.topicRequests.push({ ...final, updatedAt: spec.changedAt ?? spec.createdAt });
    spec.topics.forEach((topic) => rows.topicRequestTopics.push({ id: demoId("requesttopic", `${id}/${topic}`), requestId: id, topic }));
    rows.topicRequestSlots.push({ id: demoId("requestslot", id), requestId: id, ...spec.slot });
    const snapshot = (r: typeof final) => ({ ...r, topics: [...spec.topics].sort(), slots: [spec.slot] }) as unknown as Prisma.InputJsonValue;
    const open = snapshot({ ...final, status: "OPEN", fulfilledClassId: null });
    rows.topicRequestHistory.push({ id: demoId("requesthistory", `${id}/0`), requestId: id, actorId: userId[spec.learner], eventType: "CREATED", createdAt: spec.createdAt, after: open });
    if (spec.status !== "OPEN") {
      rows.topicRequestHistory.push({
        id: demoId("requesthistory", `${id}/1`), requestId: id, actorId: userId[spec.changedBy ?? spec.learner], eventType: "STATUS_CHANGED",
        createdAt: spec.changedAt ?? spec.createdAt, before: open, after: snapshot(final),
      });
    }
    return id;
  };
  const afternoon = { startTime: "15:00", endTime: "16:30" };
  addRequest({ key: "open-public", learner: "learner", topics: ["Chemical Equilibrium"], createdAt: hoursAgo(3), expiresAt: openRequestExpiry, status: "OPEN", note: "I keep mixing up when K changes and when only the position shifts.", slot: { day: "SATURDAY", startTime: "09:00", endTime: "10:30" } });
  addRequest({ key: "open-directed", learner: "learner", topics: ["Redox Reactions"], createdAt: hoursAgo(5), expiresAt: openRequestExpiry, status: "OPEN", directed: true, note: "Your redox class helped. Could you do one on balancing in basic solution?", slot: { day: "WEDNESDAY", ...afternoon } });
  addRequest({ key: "open-learner2", learner: "learner2", topics: ["Acid-Base Titrations"], createdAt: hoursAgo(8), expiresAt: openRequestExpiry, status: "OPEN", slot: { day: "THURSDAY", ...afternoon } });
  addRequest({ key: "accepted", learner: "learner", topics: ["Separation of Mixtures"], createdAt: past(4, 18), status: "ACCEPTED", fulfilledClass: "H", changedBy: "tutor2", changedAt: past(3, 10), slot: { day: "TUESDAY", ...afternoon } });
  addRequest({ key: "enrolled", learner: "learner", topics: ["Acid-Base Titrations"], createdAt: past(11, 18), status: "ENROLLED", fulfilledClass: "B", changedBy: "learner", changedAt: past(9, 19), slot: { day: "MONDAY", ...afternoon } });
  addRequest({ key: "fulfilled", learner: "learner", topics: ["Chemical Equilibrium"], createdAt: past(36, 18), status: "FULFILLED", fulfilledClass: "A", changedBy: "tutor", changedAt: past(14, 16), slot: { day: "FRIDAY", ...afternoon } });
  addRequest({ key: "cancelled", learner: "learner", topics: ["Galvanic Cells"], createdAt: past(15, 18), status: "CANCELLED", changedBy: "learner", changedAt: past(14, 9), note: "Found a classmate to study with.", slot: { day: "SUNDAY", startTime: "13:00", endTime: "14:30" } });

  // ─── Reports ───────────────────────────────────────────────────────────────
  const addReport = (key: string, data: Omit<Prisma.ReportCreateManyInput, "id">, violations: ReportViolationType[]) => {
    const id = demoId("report", key);
    rows.reports.push({ id, ...data });
    violations.forEach((type) => rows.reportViolations.push({ id: demoId("violation", `${id}/${type}`), reportId: id, type }));
    return id;
  };
  const pendingTutorReport = addReport("learner-tutor2-pending", { reporterId: userId.learner, targetType: "TUTOR", reportedTutorProfileId: profileId.tutor2, details: "The tutor did not show up to the second session and did not post any notice.", status: "PENDING", createdAt: past(1, 20) }, ["NO_SHOW_OR_ABSENCE", "UNPROFESSIONAL_CONDUCT"]);
  const resolvedClassReport = addReport("learner-class-resolved", { reporterId: userId.learner, targetType: "CLASS", classId: classId.E, details: "The class said it had a lab, but there is no lab equipment listed.", status: "RESOLVED", resolutionNote: "The tutor updated the description. The class was later cancelled.", reviewedById: userId.admin, reviewedAt: past(3, 10), createdAt: past(5, 20) }, ["MISLEADING_CLASS_INFO"]);
  const dismissedReport = addReport("learner-tutor2-dismissed", { reporterId: userId.learner, targetType: "TUTOR", reportedTutorProfileId: profileId.tutor2, details: "The session was moved by 30 minutes.", status: "DISMISSED", resolutionNote: "The tutor moved the session with two days' notice, which the rules allow.", reviewedById: userId.admin2, reviewedAt: past(30, 10), createdAt: past(33, 20) }, ["SCHEDULE_ABUSE"]);
  const tutorReport = addReport("tutor-learner3-pending", { reporterId: userId.tutor, targetType: "LEARNER", reportedLearnerId: userId.learner3, details: "Kept posting unrelated memes in the class chat during the session.", status: "PENDING", createdAt: past(2, 18) }, ["DISRUPTIVE_BEHAVIOR"]);
  rows.auditLogs.push(
    { id: demoId("audit", "report/resolved"), adminId: userId.admin, action: AUDIT_ACTIONS.REPORT_RESOLVED, targetType: AUDIT_TARGET_TYPES.REPORT, targetId: resolvedClassReport, createdAt: past(3, 10), reason: "The tutor updated the description." },
    { id: demoId("audit", "report/dismissed"), adminId: userId.admin2, action: AUDIT_ACTIONS.REPORT_DISMISSED, targetType: AUDIT_TARGET_TYPES.REPORT, targetId: dismissedReport, createdAt: past(30, 10), reason: "Rescheduled with enough notice." },
  );

  // ─── Grade changes, contact messages, chatbot misses ───────────────────────
  const gradeChange = (key: string, data: Omit<Prisma.GradeLevelChangeRequestCreateManyInput, "id">) => {
    const id = demoId("gradechange", key);
    rows.gradeChangeRequests.push({ id, ...data });
    return id;
  };
  const pendingGradeChange = gradeChange("learner2-pending", { userId: userId.learner2, fromGrade: "GRADE_11", toGrade: "GRADE_12", reason: "My grade level was entered wrong when I signed up.", status: "PENDING", createdAt: past(1, 9) });
  const approvedGradeChange = gradeChange("learner3-approved", { userId: userId.learner3, fromGrade: "GRADE_10", toGrade: "GRADE_11", reason: "I moved up to Grade 11 this school year.", status: "APPROVED", reviewedById: userId.admin, reviewedAt: past(25, 10), reviewNote: "Confirmed with the registrar.", createdAt: past(26, 9) });
  gradeChange("learner-cancelled", { userId: userId.learner, fromGrade: "GRADE_12", toGrade: "GRADE_11", reason: "Picked the wrong grade.", status: "CANCELLED", createdAt: past(44, 9) });
  const rejectedGradeChange = gradeChange("learner-rejected", { userId: userId.learner, fromGrade: "GRADE_12", toGrade: "GRADE_11", reason: "I want to join Grade 11 classes.", status: "REJECTED", reviewedById: userId.admin2, reviewedAt: past(40, 10), reviewNote: "Your adviser confirmed you are in Grade 12. You can still join classes for any grade.", createdAt: past(42, 9) });
  rows.auditLogs.push(
    { id: demoId("audit", "grade/approved"), adminId: userId.admin, action: AUDIT_ACTIONS.GRADE_CHANGE_APPROVED, targetType: AUDIT_TARGET_TYPES.GRADE_CHANGE_REQUEST, targetId: approvedGradeChange, createdAt: past(25, 10), reason: "Confirmed with the registrar." },
    { id: demoId("audit", "grade/rejected"), adminId: userId.admin2, action: AUDIT_ACTIONS.GRADE_CHANGE_REJECTED, targetType: AUDIT_TARGET_TYPES.GRADE_CHANGE_REQUEST, targetId: rejectedGradeChange, createdAt: past(40, 10), reason: "The adviser confirmed Grade 12." },
  );

  const contact = (key: string, data: Omit<Prisma.ContactMessageCreateManyInput, "id">) => {
    const id = demoId("contact", key);
    rows.contactMessages.push({ id, ...data });
    return id;
  };
  const contactAccess = contact("access", { name: "Rhea Bautista", email: demoEmail("rhea.bautista"), category: "ACCOUNT_ACCESS", message: "I changed my recovery email and now the reset link never arrives. Can you check my account?", status: "OPEN", createdAt: past(1, 8) });
  const contactRegistration = contact("registration", { name: "Noel Pascual", email: demoEmail("noel.pascual"), category: "REGISTRATION", message: "Our school email domain is not accepted on the sign-up page. We are from the same division.", status: "OPEN", createdAt: hoursAgo(6) });
  const contactHandled = contact("suspension", { name: "Carla Mercado", email: demoEmail("carla.mercado"), category: "SUSPENSION_OR_BAN", message: "Why was my account suspended last week?", status: "HANDLED", handledById: userId.admin2, handledAt: past(5, 10), createdAt: past(6, 20) });
  rows.auditLogs.push({ id: demoId("audit", "contact/handled"), adminId: userId.admin2, action: AUDIT_ACTIONS.CONTACT_MESSAGE_HANDLED, targetType: AUDIT_TARGET_TYPES.CONTACT_MESSAGE, targetId: contactHandled, createdAt: past(5, 10), reason: "Replied by email with the suspension reason." });
  rows.auditLogs.push({ id: demoId("audit", "user/learner2"), adminId: userId.admin2, action: AUDIT_ACTIONS.USER_APPROVED, targetType: AUDIT_TARGET_TYPES.USER, targetId: userId.learner2, createdAt: past(75, 9), reason: "Registration approved." });

  const misses: [string, "STUDENT_LEARNER" | "STUDENT_TUTOR", number][] = [
    ["how do i download my certificate", "STUDENT_LEARNER", 2], ["how do i download my certificate", "STUDENT_LEARNER", 5], ["how do i download my certificate", "STUDENT_LEARNER", 9],
    ["can i change my tutor", "STUDENT_LEARNER", 3], ["can i change my tutor", "STUDENT_LEARNER", 11],
    ["how many learners can join my class", "STUDENT_TUTOR", 4], ["how many learners can join my class", "STUDENT_TUTOR", 8],
    ["where do i see my quiz score", "STUDENT_TUTOR", 6],
  ];
  misses.forEach(([message, role, days], i) => rows.chatbotMisses.push({
    id: demoId("chatbotmiss", String(i)), message, role, userId: role === "STUDENT_TUTOR" ? userId.tutor : userId.learner, createdAt: past(days, 20),
  }));

  // ─── Notifications ─────────────────────────────────────────────────────────
  const notify = (key: string, user: PersonKey, type: NotificationType, message: string, link: string, createdAt: Date, read: boolean) =>
    rows.notifications.push({ id: demoId("notification", key), userId: userId[user], type, message, link, createdAt, readAt: read ? new Date(createdAt.getTime() + HOUR) : null });
  const subjectCode = (key: ClassKey) => `${DEMO_SUBJECT_NAME} · ${classCode[key]}`;
  const learnerTest = (key: ClassKey, n: number, kind: "pre" | "post") => `/learner/classes/${classId[key]}/sessions/${sessionId[`${key}${n}`]}/test/${kind}`;

  notify("l-pretest", "learner", "SESSION_PRETEST_OPEN", `The pre-test for Chemical Equilibrium in ${subjectCode("B")} is open.`, learnerTest("B", 2, "pre"), past(1, 10), false);
  notify("l-posttest", "learner", "SESSION_POSTTEST_OPEN", `The post-test for Acid-Base Titrations in ${subjectCode("B")} is open.`, learnerTest("B", 1, "post"), past(3, 16), false);
  notify("l-recommended", "learner", "CLASS_RECOMMENDED_BY_ADMIN", `An admin recommended ${subjectCode("H")} for you.`, `/learner/classes/${classId.H}`, past(1, 11), false);
  notify("l-accepted", "learner", "TOPIC_REQUEST_ACCEPTED", "A tutor accepted your request on Separation of Mixtures and opened a class.", `/learner/requests/${requestId.accepted}`, past(3, 10), false);
  notify("l-cancelled", "learner", "CLASS_CANCELLED", `${subjectCode("E")} was cancelled by the tutor.`, `/learner/classes/${classId.E}`, past(4, 12), true);
  notify("l-reviewed", "learner", "REPORT_REVIEWED", "An admin reviewed your report about a class.", "/learner/reports", past(3, 10), true);
  notify("l-enrolled", "learner", "TOPIC_REQUEST_ACCEPTED", "A tutor accepted your request on Acid-Base Titrations.", `/learner/requests/${requestId.enrolled}`, past(10, 10), true);
  notify("l-completed-A", "learner", "CLASS_COMPLETED", `${subjectCode("A")} is complete. Your certificate is ready.`, `/learner/classes/${classId.A}`, past(14, 16), true);
  notify("l-fulfilled", "learner", "TOPIC_REQUEST_FULFILLED", "Your request on Chemical Equilibrium was fulfilled.", `/learner/requests/${requestId.fulfilled}`, past(14, 16), true);
  notify("l-completed-J", "learner", "CLASS_COMPLETED", `${subjectCode("J")} is complete. Your certificate is ready.`, `/learner/classes/${classId.J}`, past(38, 16), true);
  notify("l-grade", "learner", "GRADE_CHANGE_REJECTED", "Your grade-level change request was not approved.", "/learner/profile", past(40, 10), true);
  notify("l3-grade", "learner3", "GRADE_CHANGE_APPROVED", "Your grade level is now Grade 11.", "/learner/profile", past(25, 10), true);

  notify("t-directed", "tutor", "TOPIC_REQUEST_DIRECTED", "A learner sent you a request on Redox Reactions.", `/tutor/requests/${requestId["open-directed"]}`, hoursAgo(5), false);
  notify("t-pretest", "tutor", "SESSION_PRETEST_TAKEN", `A learner took the pre-test for Acid-Base Titrations in ${subjectCode("B")}.`, `/tutor/classes/${classId.B}/sessions/${sessionId.B1}/test/results`, past(4, 21), true);
  notify("t-dropped", "tutor", "CLASS_ENROLLMENT_DROPPED", `A learner left ${subjectCode("B")}.`, `/tutor/classes/${classId.B}`, past(5, 18), true);
  notify("t-enrolled", "tutor", "CLASS_ENROLLMENT_NEW", `A learner joined ${subjectCode("B")}.`, `/tutor/classes/${classId.B}`, past(8, 20), true);
  notify("t-qresolved", "tutor", "QUESTION_REQUEST_RESOLVED", "Your question request for Applications of Electrochemistry was resolved.", "/tutor/assessments", past(9, 10), true);
  notify("t-qdismissed", "tutor", "QUESTION_REQUEST_DISMISSED", "Your question request for Electrochemical Potentials was dismissed.", "/tutor/assessments", past(15, 10), true);
  notify("t-cert-rejected", "tutor", "CERTIFICATION_REJECTED", "Your Electrolysis verification was not approved.", "/tutor/assessments", past(18, 10), true);
  notify("t-appeal", "tutor", "CLASS_APPEAL_REJECTED", `Your appeal for ${subjectCode("G")} was rejected.`, `/tutor/classes/${classId.G}`, past(36, 10), true);
  notify("t-cert-redox", "tutor", "CERTIFICATION_CERTIFIED", "You are now verified for Redox Reactions.", "/tutor/assessments", past(48, 10), true);
  notify("t2-enrolled", "tutor2", "CLASS_ENROLLMENT_NEW", `A learner joined ${subjectCode("H")}.`, `/tutor/classes/${classId.H}`, past(2, 19), false);

  for (const admin of ["admin", "admin2"] as const) {
    notify(`${admin}-report-tutor`, admin, "REPORT_NEW", "A learner reported a tutor.", `/admin/abuse-reports?id=${pendingTutorReport}`, past(1, 20), false);
    notify(`${admin}-report-learner`, admin, "REPORT_NEW", "A tutor reported a learner.", `/admin/abuse-reports?id=${tutorReport}`, past(2, 18), false);
    notify(`${admin}-appeal`, admin, "CLASS_APPEAL_NEW", `A tutor appealed the suspension of ${subjectCode("F")}.`, `/admin/class-appeals?id=${appealF}`, past(2, 17), false);
    notify(`${admin}-qrequest`, admin, "QUESTION_REQUEST_NEW", "A tutor asked for questions on Instrumental Analysis (Colorimetry).", `/admin/assessment/requests?id=${openQuestionRequest}`, past(1, 18), false);
    notify(`${admin}-grade`, admin, "GRADE_CHANGE_REQUEST_NEW", "A learner asked to change their grade level.", `/admin/grade-changes?id=${pendingGradeChange}`, past(1, 9), false);
    notify(`${admin}-contact-1`, admin, "CONTACT_MESSAGE_NEW", "New contact message: account access.", `/admin/contact-messages?id=${contactAccess}`, past(1, 8), false);
    notify(`${admin}-contact-2`, admin, "CONTACT_MESSAGE_NEW", "New contact message: registration.", `/admin/contact-messages?id=${contactRegistration}`, hoursAgo(6), false);
    notify(`${admin}-contact-3`, admin, "CONTACT_MESSAGE_NEW", "New contact message: suspension or ban.", `/admin/contact-messages?id=${contactHandled}`, past(6, 20), true);
  }

  return rows;
}

/** Row counts per table, for the dry-run plan. */
export function countDemoRows(rows: DemoRows) {
  return Object.fromEntries(Object.entries(rows).map(([table, list]) => [table, list.length]));
}
