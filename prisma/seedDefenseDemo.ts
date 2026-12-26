// Defense demo seed: one admin, one tutor and one learner (plus a small supporting cast) with data
// on every portal page and one live action per role. Layer it on top of `pnpm seed:simulate`.
// Accounts are demo.<role>@demo.katuwang.test. Runbook: docs/guides/defense-demo.md
// Dry run by default.
//   pnpm seed:defense                                   # print the plan, write nothing
//   pnpm seed:defense --confirm                         # create the demo data
//   pnpm seed:defense --reset --confirm                 # remove the demo data, then create it again
//   pnpm seed:defense --remove --confirm                # remove the demo data only
//   pnpm seed:defense --reset --confirm --defense-at 2027-01-15T09:00+08:00
// On any host other than localhost, DEFENSE_DEMO_PASSWORD must be set.
import "dotenv/config";
import type { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { generateAnonymousId, generateClassCode } from "../src/lib/idGenerator";
import { hashPassword } from "../src/lib/password";
import { generateCertificatePdf } from "../src/lib/certificates/pdf";
import { isSeedEmail } from "./curriculumDemoData";
import { isSimEmail, SIM_EMAIL_DOMAIN } from "./simulatedHistoryData";
import { SEED_TRANSACTION_TIMEOUT_MS } from "./seedTransaction";
import { DEMO_BANK, DEMO_QUESTION_TAG } from "./defenseDemoQuestions";
import {
  DEMO_EMAIL_DOMAIN, DEMO_ID_COUNTS, DEMO_PEOPLE, DEMO_SUBJECT, LEGACY_DEMO_EMAILS, LIVE_QUIZ_TOPIC,
  buildDefenseDemo, countDemoRows, demoEmail, resolveDefenseAt, type DemoIds, type DemoRows,
} from "./defenseDemoData";

type Tx = Prisma.TransactionClient;
const TRANSACTION_OPTIONS = { maxWait: 20_000, timeout: SEED_TRANSACTION_TIMEOUT_MS };
const LOCAL_PASSWORD = "DefenseDemo123!";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const REQUIRED_TOPICS = [
  ...Object.keys(DEMO_BANK), "Redox Reactions", "Electrolysis", "Separation of Mixtures", "Electrochemical Potentials",
  "Strength and Concentration of Acids and Bases", "Instrumental Analysis (Colorimetry)", "Applications of Electrochemistry",
];
/** Settings whose non-default value would break a live demo step. */
const SETTING_WARNINGS: Record<string, (value: string) => string | null> = {
  matchingEnabled: (v) => (v === "false" ? "Matching is off: Find Tutors, Match and accepting requests will fail." : null),
  sessionTestsEnabled: (v) => (v === "false" ? "Session tests are off: the live pre/post-test steps will fail." : null),
  chatbotEnabled: (v) => (v === "false" ? "The chatbot is off." : null),
  requireCertificationForClassCreation: (v) => (v === "true" ? "Class creation needs certification: the tutor can only create classes on certified topics." : null),
  profilePictureRequirement: (v) => (v !== "OPTIONAL" ? `profilePictureRequirement is ${v}: demo accounts have no picture, so enrolling or publishing may be blocked.` : null),
};

const demoUserWhere = {
  OR: [{ email: { endsWith: `@${DEMO_EMAIL_DOMAIN}` } }, { email: { in: LEGACY_DEMO_EMAILS } }],
} satisfies Prisma.UserWhereInput;

function argValue(flag: string) {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function databaseTarget() {
  const url = new URL(process.env.DATABASE_URL ?? "mysql://unknown/unknown");
  return { host: url.hostname, database: url.pathname.replace(/^\//, ""), local: LOCAL_HOSTS.has(url.hostname) };
}

/** Remove every row owned by a demo account or tagged as a demo question. IDs are never reused. */
async function removeDemo(tx: Tx) {
  const users = await tx.user.findMany({ where: demoUserWhere, select: { id: true, tutorProfile: { select: { id: true } } } });
  const userIds = users.map((u) => u.id);
  const profileIds = users.flatMap((u) => (u.tutorProfile ? [u.tutorProfile.id] : []));
  const classIds = (await tx.tutorClass.findMany({ where: { tutorProfileId: { in: profileIds } }, select: { id: true } })).map((c) => c.id);
  const questionWhere = { OR: [{ prompt: { startsWith: DEMO_QUESTION_TAG } }, { createdById: { in: userIds } }] } satisfies Prisma.AssessmentQuestionWhereInput;

  await tx.notification.deleteMany({ where: { userId: { in: userIds } } });
  await tx.auditLog.deleteMany({ where: { adminId: { in: userIds } } });
  await tx.chatbotMiss.deleteMany({ where: { userId: { in: userIds } } });
  await tx.contactMessage.deleteMany({ where: { email: { endsWith: `@${DEMO_EMAIL_DOMAIN}` } } });
  await tx.contactMessage.updateMany({ where: { handledById: { in: userIds } }, data: { handledById: null } });
  await tx.classRecommendation.deleteMany({ where: { OR: [{ adminId: { in: userIds } }, { learnerId: { in: userIds } }, { classId: { in: classIds } }] } });
  await tx.gradeLevelChangeRequest.deleteMany({ where: { userId: { in: userIds } } });
  await tx.gradeLevelChangeRequest.updateMany({ where: { reviewedById: { in: userIds } }, data: { reviewedById: null } });
  await tx.report.deleteMany({ where: { OR: [{ reporterId: { in: userIds } }, { reportedLearnerId: { in: userIds } }, { reportedTutorProfileId: { in: profileIds } }, { classId: { in: classIds } }] } });
  await tx.report.updateMany({ where: { reviewedById: { in: userIds } }, data: { reviewedById: null } });
  await tx.topicRequest.deleteMany({ where: { learnerId: { in: userIds } } });
  // Requests by other learners keep their history; they only lose the link to a demo tutor or class.
  await tx.topicRequest.updateMany({ where: { directedTutorProfileId: { in: profileIds } }, data: { directedTutorProfileId: null } });
  await tx.topicRequest.updateMany({ where: { fulfilledClassId: { in: classIds } }, data: { fulfilledClassId: null } });
  await tx.completionCertificate.deleteMany({ where: { OR: [{ classId: { in: classIds } }, { learnerId: { in: userIds } }, { tutorId: { in: userIds } }] } });
  await tx.sessionTestAttempt.deleteMany({ where: { OR: [{ learnerId: { in: userIds } }, { sessionTest: { session: { classId: { in: classIds } } } }] } });
  await tx.sessionTest.deleteMany({ where: { session: { classId: { in: classIds } } } });
  await tx.classAppeal.updateMany({ where: { reviewedById: { in: userIds } }, data: { reviewedById: null } });
  await tx.tutorClass.deleteMany({ where: { id: { in: classIds } } });
  await tx.topicCertification.deleteMany({ where: { tutorProfileId: { in: profileIds } } });
  await tx.assessmentAttempt.deleteMany({ where: { tutorProfileId: { in: profileIds } } });
  await tx.questionRequest.deleteMany({ where: { tutorProfileId: { in: profileIds } } });
  await tx.questionRequest.updateMany({ where: { resolvedById: { in: userIds } }, data: { resolvedById: null } });
  const questions = await tx.assessmentQuestion.deleteMany({ where: questionWhere });
  await tx.tutorProfile.deleteMany({ where: { id: { in: profileIds } } });
  await tx.user.deleteMany({ where: { id: { in: userIds } } });
  return { users: userIds.length, classes: classIds.length, questions: questions.count };
}

async function writeRows(tx: Tx, rows: DemoRows, pdfs: Map<string, Uint8Array>) {
  await tx.user.createMany({ data: rows.users });
  await tx.tutorProfile.createMany({ data: rows.tutorProfiles });
  await tx.assessmentQuestion.createMany({ data: rows.questions });
  await tx.assessmentOption.createMany({ data: rows.options });
  await tx.assessmentAttempt.createMany({ data: rows.assessmentAttempts });
  await tx.assessmentAttemptItem.createMany({ data: rows.assessmentAttemptItems });
  await tx.topicCertification.createMany({ data: rows.topicCertifications });
  await tx.questionRequest.createMany({ data: rows.questionRequests });
  await tx.tutorClass.createMany({ data: rows.classes });
  await tx.classTopic.createMany({ data: rows.classTopics });
  await tx.classSession.createMany({ data: rows.classSessions });
  await tx.classEnrollment.createMany({ data: rows.enrollments });
  await tx.sessionTest.createMany({ data: rows.sessionTests });
  await tx.sessionTestQuestion.createMany({ data: rows.sessionTestQuestions });
  await tx.sessionTestAttempt.createMany({ data: rows.sessionTestAttempts });
  await tx.sessionTestAttemptItem.createMany({ data: rows.sessionTestAttemptItems });
  await tx.completionCertificate.createMany({ data: rows.certificates.map((c) => ({ ...c, pdf: Buffer.from(pdfs.get(c.id as string)!) })) });
  await tx.classAppeal.createMany({ data: rows.classAppeals });
  await tx.classRecommendation.createMany({ data: rows.classRecommendations });
  await tx.topicRequest.createMany({ data: rows.topicRequests });
  await tx.topicRequestTopic.createMany({ data: rows.topicRequestTopics });
  await tx.topicRequestSlot.createMany({ data: rows.topicRequestSlots });
  await tx.topicRequestHistory.createMany({ data: rows.topicRequestHistory });
  await tx.report.createMany({ data: rows.reports });
  await tx.reportViolation.createMany({ data: rows.reportViolations });
  await tx.gradeLevelChangeRequest.createMany({ data: rows.gradeChangeRequests });
  await tx.contactMessage.createMany({ data: rows.contactMessages });
  await tx.chatbotMiss.createMany({ data: rows.chatbotMisses });
  await tx.auditLog.createMany({ data: rows.auditLogs });
  await tx.notification.createMany({ data: rows.notifications });
}

/** Stops the run when the catalog is missing; prints warnings for anything that only weakens the demo. */
async function preflight() {
  const subject = await prisma.subject.findUnique({ where: { slug: DEMO_SUBJECT }, include: { topics: { where: { active: true }, select: { name: true } } } });
  if (!subject?.active) throw new Error(`Catalog subject ${DEMO_SUBJECT} is missing or inactive. Run pnpm seed first.`);
  const active = new Set(subject.topics.map((t) => t.name));
  const missing = REQUIRED_TOPICS.filter((t) => !active.has(t));
  if (missing.length) throw new Error(`Catalog topics missing or inactive in ${DEMO_SUBJECT}: ${missing.join(", ")}. Run pnpm seed first.`);

  const warnings: string[] = [];
  const simUsers = await prisma.user.count({ where: { email: { endsWith: `@${SIM_EMAIL_DOMAIN}` } } });
  if (simUsers === 0) warnings.push("No simulated users found. The demo works, but admin charts will be thin. Run pnpm seed:simulate --confirm first.");
  const settings = await prisma.platformSetting.findMany({ where: { key: { in: Object.keys(SETTING_WARNINGS) } } });
  for (const { key, value } of settings) {
    const warning = SETTING_WARNINGS[key](value);
    if (warning) warnings.push(warning);
  }
  return { simUsers, settings: Object.fromEntries(settings.map((s) => [s.key, s.value])), warnings };
}

async function reserveIds(): Promise<DemoIds> {
  const take = async (n: number, next: () => Promise<string>) => {
    const ids: string[] = [];
    for (let i = 0; i < n; i++) ids.push(await next());
    return ids;
  };
  return {
    admins: await take(DEMO_ID_COUNTS.admins, () => generateAnonymousId("ADMIN")),
    tutors: await take(DEMO_ID_COUNTS.tutors, () => generateAnonymousId("TUTOR")),
    learners: await take(DEMO_ID_COUNTS.learners, () => generateAnonymousId("LEARNER")),
    classCodes: await take(DEMO_ID_COUNTS.classCodes, generateClassCode),
  };
}

/** Placeholder IDs for the dry run, so it reserves nothing. */
function placeholderIds(): DemoIds {
  const fill = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => `${prefix}-DRY${i + 1}`);
  return { admins: fill(DEMO_ID_COUNTS.admins, "ADM"), tutors: fill(DEMO_ID_COUNTS.tutors, "TUT"), learners: fill(DEMO_ID_COUNTS.learners, "STU"), classCodes: fill(DEMO_ID_COUNTS.classCodes, "C") };
}

async function main() {
  const confirm = process.argv.includes("--confirm");
  const reset = process.argv.includes("--reset");
  const removing = process.argv.includes("--remove");
  const target = databaseTarget();
  const now = new Date();
  const defenseAt = resolveDefenseAt(now, argValue("--defense-at"));

  for (const p of DEMO_PEOPLE) {
    const email = demoEmail(p.local);
    if (isSeedEmail(email) || isSimEmail(email)) throw new Error(`${email} overlaps another seed's accounts.`);
  }

  const existing = await prisma.user.count({ where: demoUserWhere });
  console.log(`Database: ${target.database} on ${target.host}${target.local ? " (local)" : ""}`);
  console.log(`Existing demo accounts: ${existing}`);

  if (removing) {
    if (!confirm) return console.log("Dry run: add --confirm to remove every demo account and the rows it owns.");
    const removed = await prisma.$transaction(removeDemo, TRANSACTION_OPTIONS);
    return console.log("Removed:", removed);
  }

  if (existing > 0 && !reset) throw new Error("Demo accounts already exist. Re-run with --reset --confirm to replace them.");
  const password = process.env.DEFENSE_DEMO_PASSWORD || (target.local ? LOCAL_PASSWORD : "");
  if (!password) console.warn("WARNING: DEFENSE_DEMO_PASSWORD is not set. --confirm will refuse to seed this non-local database without it.");
  else if (password.length < 8) throw new Error("DEFENSE_DEMO_PASSWORD must be at least 8 characters.");

  const check = await preflight();
  console.log(`Simulated users: ${check.simUsers}. Stored settings:`, check.settings);
  check.warnings.forEach((w) => console.warn(`WARNING: ${w}`));
  console.log(`Defense time: ${defenseAt.toISOString()} (open requests stay open until 2 days after it)`);

  const plan = buildDefenseDemo({ now, defenseAt, passwordHash: "", ids: placeholderIds() });
  console.log("Rows to create:", countDemoRows(plan));
  console.log("Main accounts:", DEMO_PEOPLE.filter((p) => p.main).map((p) => `${demoEmail(p.local)} (${p.role})`).join(", "));
  console.log(`Live quiz topic for the tutor: ${LIVE_QUIZ_TOPIC}`);
  if (!confirm) return console.log(`Dry run: nothing written. Add ${reset ? "--reset " : ""}--confirm to create the demo data.`);
  if (!password) throw new Error("Set DEFENSE_DEMO_PASSWORD before seeding a non-local database, so the demo password is not the one in the repo.");

  const ids = await reserveIds();
  const rows = buildDefenseDemo({ now, defenseAt, passwordHash: await hashPassword(password), ids });
  const pdfs = new Map<string, Uint8Array>();
  for (const c of rows.certificates) pdfs.set(c.id as string, await generateCertificatePdf(c));

  const removed = await prisma.$transaction(async (tx) => {
    const before = reset ? await removeDemo(tx) : null;
    await writeRows(tx, rows, pdfs);
    return before;
  }, TRANSACTION_OPTIONS);

  if (removed) console.log("Removed previous demo data:", removed);
  console.log("Created the defense demo.");
  console.log("Accounts:", rows.users.map((u) => `${u.email} ${u.anonymousId} ${u.role}${u.status === "PENDING" ? " (pending)" : ""}`).join("\n          "));
  console.log(target.local && !process.env.DEFENSE_DEMO_PASSWORD ? `Password: ${LOCAL_PASSWORD}` : "Password: the value of DEFENSE_DEMO_PASSWORD");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
