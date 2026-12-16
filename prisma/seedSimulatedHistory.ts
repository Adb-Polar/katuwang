// Simulated-history seed: about 30 tutors, 150 learners and 120 classes spread over the last
// six months, with enrollments, pre/post tests, certifications, topic requests, reports and
// notifications. Accounts are <role>.NNN@sim.katuwang.test with password Katuwang_007.
// Needs the catalog (pnpm seed) and an admin (pnpm seed:super-admin); the question bank
// (pnpm seed:questions) is optional but needed for tests and qualification quizzes.
// Dry run by default.
//   pnpm seed:simulate                    # print the plan, write nothing
//   pnpm seed:simulate --confirm          # create the simulated history
//   pnpm seed:simulate --reset --confirm  # remove it, then create it again
//   pnpm seed:simulate --remove --confirm # remove it only
import type { GradeLevel, Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/password";
import { isSeedEmail } from "./curriculumDemoData";
import { SEED_TRANSACTION_TIMEOUT_MS } from "./seedTransaction";
import {
  SIM_EMAIL_DOMAIN, SIM_PASSWORD, SIM_SCALE, countRows, generateSimulatedHistory, simEmail,
  type SimBankQuestion, type SimCatalogTopic, type SimInput, type SimRows,
} from "./simulatedHistoryData";

type Tx = Prisma.TransactionClient;
const BATCH = 500;
const TRANSACTION_OPTIONS = { maxWait: 20_000, timeout: SEED_TRANSACTION_TIMEOUT_MS };

async function loadInputs(): Promise<Omit<SimInput, "passwordHash" | "idStart">> {
  const subjects = await prisma.subject.findMany({ where: { active: true }, include: { topics: { where: { active: true } } } });
  const topics: SimCatalogTopic[] = subjects.flatMap((subject) => subject.topics.map((topic) => ({
    subject: subject.slug, topic: topic.name,
    gradeLevels: gradesOf(topic.gradeLevels) ?? gradesOf(subject.gradeLevels) ?? ["GRADE_7", "GRADE_8", "GRADE_9", "GRADE_10", "GRADE_11", "GRADE_12"],
  })));
  if (topics.length === 0) throw new Error("The catalog is empty. Run pnpm seed first.");
  const admin = await prisma.user.findFirst({ where: { role: { in: ["SUPER_ADMIN", "ADMIN"] }, status: "ACTIVE" }, orderBy: [{ role: "asc" }, { createdAt: "asc" }], select: { id: true } });
  if (!admin) throw new Error("No active admin to review the simulated reports. Run pnpm seed:super-admin first.");
  const bank: SimBankQuestion[] = await prisma.assessmentQuestion.findMany({
    where: { origin: "BANK", active: true },
    select: { id: true, subject: true, topic: true, options: { select: { id: true, isCorrect: true }, orderBy: { position: "asc" } } },
    orderBy: { id: "asc" },
  });
  return { now: new Date(), topics, bank, adminId: admin.id };
}

function gradesOf(value: Prisma.JsonValue): GradeLevel[] | null {
  return Array.isArray(value) && value.length > 0 ? (value as GradeLevel[]) : null;
}

/** Take a block of N numbers from a counter in one atomic step; returns the first number. */
async function reserve(tx: Tx, role: "TUTOR" | "LEARNER" | "CLASS", n: number): Promise<number> {
  const row = await tx.idCounter.upsert({ where: { role }, create: { role, count: n }, update: { count: { increment: n } } });
  return row.count - n + 1;
}

async function peek(role: string): Promise<number> {
  return ((await prisma.idCounter.findUnique({ where: { role } }))?.count ?? 0) + 1;
}

/** Refuse if a reserved ID is already used (a counter that fell behind imported data). */
async function assertFree(tx: Tx, rows: SimRows) {
  const ids = rows.users.map((u) => u.anonymousId);
  const codes = rows.classes.map((c) => c.code);
  const takenIds = await tx.user.count({ where: { anonymousId: { in: ids } } });
  const takenCodes = await tx.tutorClass.count({ where: { code: { in: codes } } });
  if (takenIds || takenCodes) throw new Error("Reserved anonymous IDs or class codes are already in use. Fix the id_counters table, then retry.");
}

async function insert<T>(rows: T[], write: (data: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += BATCH) await write(rows.slice(i, i + BATCH));
}

async function writeRows(tx: Tx, rows: SimRows) {
  await insert(rows.users, (data) => tx.user.createMany({ data }));
  await insert(rows.tutorProfiles, (data) => tx.tutorProfile.createMany({ data }));
  await insert(rows.assessmentAttempts, (data) => tx.assessmentAttempt.createMany({ data }));
  await insert(rows.assessmentAttemptItems, (data) => tx.assessmentAttemptItem.createMany({ data }));
  await insert(rows.topicCertifications, (data) => tx.topicCertification.createMany({ data }));
  await insert(rows.classes, (data) => tx.tutorClass.createMany({ data }));
  await insert(rows.classTopics, (data) => tx.classTopic.createMany({ data }));
  await insert(rows.classSessions, (data) => tx.classSession.createMany({ data }));
  await insert(rows.enrollments, (data) => tx.classEnrollment.createMany({ data }));
  await insert(rows.sessionTests, (data) => tx.sessionTest.createMany({ data }));
  await insert(rows.sessionTestQuestions, (data) => tx.sessionTestQuestion.createMany({ data }));
  await insert(rows.sessionTestAttempts, (data) => tx.sessionTestAttempt.createMany({ data }));
  await insert(rows.sessionTestAttemptItems, (data) => tx.sessionTestAttemptItem.createMany({ data }));
  await insert(rows.topicRequests, (data) => tx.topicRequest.createMany({ data }));
  await insert(rows.topicRequestTopics, (data) => tx.topicRequestTopic.createMany({ data }));
  await insert(rows.topicRequestSlots, (data) => tx.topicRequestSlot.createMany({ data }));
  await insert(rows.topicRequestHistory, (data) => tx.topicRequestHistory.createMany({ data }));
  await insert(rows.reports, (data) => tx.report.createMany({ data }));
  await insert(rows.reportViolations, (data) => tx.reportViolation.createMany({ data }));
  await insert(rows.notifications, (data) => tx.notification.createMany({ data }));
}

const simUserWhere = { email: { endsWith: `@${SIM_EMAIL_DOMAIN}` } } satisfies Prisma.UserWhereInput;

/** Remove every row owned by a simulated account. Counters are not wound back, so IDs are never reused. */
async function removeSimulated(tx: Tx) {
  const users = await tx.user.findMany({ where: simUserWhere, select: { id: true, tutorProfile: { select: { id: true } } } });
  const userIds = users.map((u) => u.id);
  const profileIds = users.flatMap((u) => (u.tutorProfile ? [u.tutorProfile.id] : []));
  if (userIds.length === 0) return 0;
  const classIds = (await tx.tutorClass.findMany({ where: { tutorProfileId: { in: profileIds } }, select: { id: true } })).map((c) => c.id);

  await tx.notification.deleteMany({ where: { userId: { in: userIds } } });
  await tx.report.deleteMany({ where: { OR: [{ reporterId: { in: userIds } }, { reportedLearnerId: { in: userIds } }, { reportedTutorProfileId: { in: profileIds } }, { classId: { in: classIds } }] } });
  await tx.topicRequest.deleteMany({ where: { learnerId: { in: userIds } } });
  // Requests by real learners keep their history; they only lose the link to a simulated tutor or class.
  await tx.topicRequest.updateMany({ where: { directedTutorProfileId: { in: profileIds } }, data: { directedTutorProfileId: null } });
  await tx.topicRequest.updateMany({ where: { fulfilledClassId: { in: classIds } }, data: { fulfilledClassId: null } });
  await tx.completionCertificate.deleteMany({ where: { OR: [{ classId: { in: classIds } }, { learnerId: { in: userIds } }, { tutorId: { in: userIds } }] } });
  await tx.sessionTestAttempt.deleteMany({ where: { learnerId: { in: userIds } } });
  await tx.sessionTest.deleteMany({ where: { session: { classId: { in: classIds } } } });
  await tx.tutorClass.deleteMany({ where: { id: { in: classIds } } });
  await tx.topicCertification.deleteMany({ where: { tutorProfileId: { in: profileIds } } });
  await tx.assessmentAttempt.deleteMany({ where: { tutorProfileId: { in: profileIds } } });
  await tx.questionRequest.deleteMany({ where: { tutorProfileId: { in: profileIds } } });
  await tx.chatbotMiss.updateMany({ where: { userId: { in: userIds } }, data: { userId: null } });
  await tx.tutorProfile.deleteMany({ where: { id: { in: profileIds } } });
  await tx.user.deleteMany({ where: { id: { in: userIds } } });
  return userIds.length;
}

async function main() {
  const confirm = process.argv.includes("--confirm");
  const reset = process.argv.includes("--reset");
  const removing = process.argv.includes("--remove");
  // The curriculum rebuild owns isSeedEmail() accounts; these must never match it.
  if (isSeedEmail(simEmail("tutor", 1)) || isSeedEmail(simEmail("learner", 1))) throw new Error("Simulated emails overlap the curriculum seed's accounts.");

  const existing = await prisma.user.count({ where: simUserWhere });
  if (removing) {
    if (!confirm) {
      console.log(`Dry run: ${existing} simulated account(s) and everything they own would be removed. Add --confirm to remove.`);
      return;
    }
    const removed = await prisma.$transaction(removeSimulated, TRANSACTION_OPTIONS);
    console.log(`Removed ${removed} simulated account(s) and their data.`);
    return;
  }
  if (existing > 0 && !reset) throw new Error(`${existing} simulated accounts already exist. Re-run with --reset --confirm to replace them.`);

  const inputs = await loadInputs();
  if (inputs.bank.length === 0) console.warn("No question bank found: tests and qualification quizzes are skipped. Run pnpm seed:questions first to include them.");

  if (!confirm) {
    const idStart = { tutor: await peek("TUTOR"), learner: await peek("LEARNER"), classCode: await peek("CLASS") };
    const plan = countRows(generateSimulatedHistory({ ...inputs, passwordHash: "", idStart }));
    console.log("Simulated history plan:", { ...plan, catalogTopics: inputs.topics.length, bankQuestions: inputs.bank.length, replacesExisting: existing });
    console.log("Dry run: nothing written. Add --confirm to create it.");
    return;
  }

  const passwordHash = await hashPassword(SIM_PASSWORD);
  const counts = await prisma.$transaction(async (tx) => {
    if (reset) await removeSimulated(tx);
    const idStart = {
      tutor: await reserve(tx, "TUTOR", SIM_SCALE.tutors),
      learner: await reserve(tx, "LEARNER", SIM_SCALE.learners),
      classCode: await reserve(tx, "CLASS", SIM_SCALE.classes),
    };
    const rows = generateSimulatedHistory({ ...inputs, passwordHash, idStart });
    await assertFree(tx, rows);
    await writeRows(tx, rows);
    return countRows(rows);
  }, TRANSACTION_OPTIONS);

  console.log("Created simulated history:", counts);
  console.log(`Log in as ${simEmail("tutor", 1)} or ${simEmail("learner", 1)} with password ${SIM_PASSWORD}.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
