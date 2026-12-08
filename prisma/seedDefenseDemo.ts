// Defense demo seed: one tutor and one learner with a completed class (pre- and post-test results)
// and a scheduled class with no test activity. Dry run by default.
//   pnpm exec tsx prisma/seedDefenseDemo.ts                    # print the plan, write nothing
//   pnpm exec tsx prisma/seedDefenseDemo.ts --confirm          # create the demo data
//   pnpm exec tsx prisma/seedDefenseDemo.ts --reset --confirm  # remove previous demo data, then create it again
//   pnpm exec tsx prisma/seedDefenseDemo.ts --remove --confirm # remove the demo data only
import type { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { generateAnonymousId, generateClassCode } from "../src/lib/idGenerator";
import { hashPassword } from "../src/lib/password";

const TUTOR_EMAIL = "defense.tutor@katuwang.test";
const LEARNER_EMAIL = "defense.learner@katuwang.test";
const PASSWORD = "DefenseDemo123!";
const SUBJECT = "SSHS_CHEMISTRY_3";
const TESTED_TOPIC = "Chemical Equilibrium";
const UNTESTED_TOPIC = "Acid-Base Titrations";
const QUESTION_TAG = "[Defense demo]";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
// A remote database can take longer than Prisma's 5-second default for these inserts.
const TRANSACTION_OPTIONS = { maxWait: 20_000, timeout: 120_000 };

type QuestionSeed = { prompt: string; correct: string; wrong: [string, string, string] };

const QUESTIONS: QuestionSeed[] = [
  {
    prompt: "For N2(g) + 3H2(g) ⇌ 2NH3(g), the forward reaction is exothermic. What happens when the volume is reduced at constant temperature?",
    correct: "The position shifts toward NH3, because the product side has fewer gas molecules.",
    wrong: ["The position shifts toward N2 and H2.", "Nothing changes, because pressure does not affect gas equilibria.", "The equilibrium constant K increases."],
  },
  {
    prompt: "What is the effect of adding a catalyst to a system at equilibrium?",
    correct: "It speeds up the forward and reverse reactions equally, so the equilibrium position is unchanged.",
    wrong: ["It increases the yield of the products.", "It shifts the equilibrium toward the reactants.", "It increases the value of K."],
  },
  {
    prompt: "Which expression is Kc for 2SO2(g) + O2(g) ⇌ 2SO3(g)?",
    correct: "[SO3]^2 / ([SO2]^2 [O2])",
    wrong: ["[SO2]^2 [O2] / [SO3]^2", "[SO3] / ([SO2] [O2])", "[SO3]^2 / ([SO2] [O2])"],
  },
  {
    prompt: "At constant temperature, more reactant is added to a system at equilibrium. What happens?",
    correct: "The system shifts toward the products, and K stays the same.",
    wrong: ["The system shifts toward the reactants, and K decreases.", "K increases and the reactants are used up.", "Nothing happens until a catalyst is added."],
  },
  {
    prompt: "For an exothermic reaction at equilibrium, what happens to K when the temperature is increased?",
    correct: "K decreases, because the equilibrium shifts toward the reactants.",
    wrong: ["K increases, because heat favors the products.", "K stays the same, because temperature does not affect K.", "K doubles for every 10 °C rise."],
  },
];

// Pre-test: 2 of 5 correct (40%). Post-test: 4 of 5 correct (80%).
const PRE_CORRECT = [false, true, false, true, false];
const POST_CORRECT = [true, true, true, true, false];

function optionsFor(question: QuestionSeed, questionIndex: number) {
  const correctAt = questionIndex % 4;
  const wrong = [...question.wrong];
  return Array.from({ length: 4 }, (_, position) => ({
    text: position === correctAt ? question.correct : wrong.shift()!,
    isCorrect: position === correctAt,
    position: position + 1,
  }));
}

async function removeExistingDemo() {
  const users = await prisma.user.findMany({
    where: { email: { in: [TUTOR_EMAIL, LEARNER_EMAIL] } },
    select: { id: true, tutorProfile: { select: { id: true } } },
  });
  if (users.length === 0) {
    console.log("No demo accounts found.");
    return;
  }
  const profileIds = users.flatMap((u) => (u.tutorProfile ? [u.tutorProfile.id] : []));
  const userIds = users.map((u) => u.id);
  await prisma.$transaction(async (tx) => {
    await tx.sessionTest.deleteMany({ where: { session: { class: { tutorProfileId: { in: profileIds } } } } });
    await tx.assessmentQuestion.deleteMany({ where: { prompt: { startsWith: QUESTION_TAG } } });
    await tx.tutorClass.deleteMany({ where: { tutorProfileId: { in: profileIds } } });
    await tx.tutorProfile.deleteMany({ where: { id: { in: profileIds } } });
    await tx.user.deleteMany({ where: { id: { in: userIds } } });
  }, TRANSACTION_OPTIONS);
  console.log(`Removed ${users.length} previous demo account(s).`);
}

async function main() {
  const confirm = process.argv.includes("--confirm");
  const reset = process.argv.includes("--reset");

  if (process.argv.includes("--remove")) {
    if (!confirm) {
      console.log("Dry run: add --confirm to remove the demo accounts, their classes, tests and questions.");
      return;
    }
    await removeExistingDemo();
    console.log("Demo data removal finished.");
    return;
  }

  const existing = await prisma.user.count({ where: { email: { in: [TUTOR_EMAIL, LEARNER_EMAIL] } } });
  if (existing > 0 && !reset) {
    throw new Error("Demo accounts already exist. Re-run with --reset --confirm to replace them.");
  }

  const now = Date.now();
  const testedSessionAt = new Date(now - 7 * DAY_MS);
  const upcomingSessionAt = new Date(now + 3 * DAY_MS);

  const plan = {
    tutor: `${TUTOR_EMAIL} (Grade 12, Luna) certified in ${TESTED_TOPIC} and ${UNTESTED_TOPIC}`,
    learner: `${LEARNER_EMAIL} (Grade 11, Bonifacio), enrolled in both classes`,
    completedClass: `${SUBJECT} / ${TESTED_TOPIC}: session 7 days ago, pre-test 40%, post-test 80%`,
    scheduledClass: `${SUBJECT} / ${UNTESTED_TOPIC}: session in 3 days, no test, no attempts`,
    questions: `${QUESTIONS.length} tagged questions for ${TESTED_TOPIC}`,
    password: PASSWORD,
  };
  console.log("Defense demo plan:", plan);

  if (!confirm) {
    console.log("Dry run: nothing written. Add --confirm to create the demo data.");
    return;
  }

  if (reset) await removeExistingDemo();

  const tutorAnonymousId = await generateAnonymousId("TUTOR");
  const learnerAnonymousId = await generateAnonymousId("LEARNER");
  const passwordHash = await hashPassword(PASSWORD);
  const classCodes = [await generateClassCode(), await generateClassCode()];

  const verifiedAt = new Date();
  const result = await prisma.$transaction(async (tx) => {
    const tutorUser = await tx.user.create({
      data: {
        anonymousId: tutorAnonymousId,
        firstName: "Dana",
        lastName: "Defense",
        email: TUTOR_EMAIL,
        password: passwordHash,
        role: "STUDENT_TUTOR",
        gradeLevel: "GRADE_12",
        section: "Luna",
        consentGiven: true,
        emailVerifiedAt: verifiedAt,
        tutorProfile: {
          create: {
            topicCertifications: {
              create: [TESTED_TOPIC, UNTESTED_TOPIC].map((topic) => ({
                subject: SUBJECT,
                topic,
                status: "CERTIFIED",
                approvalMethod: "MANUAL",
                certifiedAt: verifiedAt,
                reviewedAt: verifiedAt,
              })),
            },
          },
        },
      },
      include: { tutorProfile: true },
    });
    const tutorProfileId = tutorUser.tutorProfile!.id;

    const learner = await tx.user.create({
      data: {
        anonymousId: learnerAnonymousId,
        firstName: "Lia",
        lastName: "Learner",
        email: LEARNER_EMAIL,
        password: passwordHash,
        role: "STUDENT_LEARNER",
        gradeLevel: "GRADE_11",
        section: "Bonifacio",
        consentGiven: true,
        emailVerifiedAt: verifiedAt,
      },
    });

    const testedClass = await tx.tutorClass.create({
      data: {
        code: classCodes[0],
        tutorProfileId,
        subject: SUBJECT,
        gradeLevel: "GRADE_11",
        description: "Completed demo class with pre- and post-test results.",
        maxStudents: 5,
        status: "COMPLETED",
        completedAt: new Date(testedSessionAt.getTime() + 60 * MINUTE_MS),
        topics: { create: [{ topic: TESTED_TOPIC }] },
        enrollments: { create: [{ learnerId: learner.id, enrolledAt: new Date(testedSessionAt.getTime() - 14 * DAY_MS) }] },
        sessions: {
          create: {
            topic: TESTED_TOPIC,
            scheduledAt: testedSessionAt,
            duration: 60,
            status: "COMPLETED",
          },
        },
      },
      include: { sessions: true },
    });
    const testedSession = testedClass.sessions[0];

    const questions: Array<Prisma.AssessmentQuestionGetPayload<{ include: { options: true } }>> = [];
    for (const [index, question] of QUESTIONS.entries()) {
      questions.push(
        await tx.assessmentQuestion.create({
          data: {
            subject: SUBJECT,
            topic: TESTED_TOPIC,
            prompt: `${QUESTION_TAG} ${question.prompt}`,
            explanation: question.correct,
            origin: "BANK",
            reviewStatus: "APPROVED",
            createdById: tutorUser.id,
            options: { create: optionsFor(question, index) },
          },
          include: { options: true },
        }),
      );
    }

    const pretestClosedAt = new Date(testedSessionAt.getTime() + 30 * MINUTE_MS);
    const posttestOpenedAt = new Date(testedSessionAt.getTime() + 60 * MINUTE_MS);
    const closedAt = new Date(testedSessionAt.getTime() + DAY_MS);

    const test = await tx.sessionTest.create({
      data: {
        sessionId: testedSession.id,
        title: `${TESTED_TOPIC} pre- and post-test`,
        instructions: "Answer every question. The pre-test runs before the session; the post-test opens after it.",
        timeLimitMinutes: 20,
        status: "CLOSED",
        publishedAt: testedSessionAt,
        pretestClosedAt,
        posttestOpenedAt,
        closedAt,
        questions: { create: questions.map((q, i) => ({ questionId: q.id, position: i + 1 })) },
      },
    });

    const attemptFor = (kind: "PRE" | "POST", correctFlags: boolean[], startedAt: Date) => ({
      sessionTestId: test.id,
      learnerId: learner.id,
      kind,
      status: "SUBMITTED" as const,
      totalQuestions: questions.length,
      correctCount: correctFlags.filter(Boolean).length,
      scorePercent: Math.round((correctFlags.filter(Boolean).length / questions.length) * 100),
      startedAt,
      submittedAt: new Date(startedAt.getTime() + 10 * MINUTE_MS),
      timeLimitMinutes: 20,
      items: {
        create: questions.map((q, i) => {
          const correctOption = q.options.find((o) => o.isCorrect)!;
          const wrongOption = q.options.find((o) => !o.isCorrect)!;
          const chosen = correctFlags[i] ? correctOption : wrongOption;
          return { questionId: q.id, position: i + 1, selectedOptionId: chosen.id, isCorrect: correctFlags[i] };
        }),
      },
    });

    await tx.sessionTestAttempt.create({
      data: attemptFor("PRE", PRE_CORRECT, new Date(testedSessionAt.getTime() + 5 * MINUTE_MS)),
    });
    await tx.sessionTestAttempt.create({
      data: attemptFor("POST", POST_CORRECT, new Date(posttestOpenedAt.getTime() + 5 * MINUTE_MS)),
    });

    const scheduledClass = await tx.tutorClass.create({
      data: {
        code: classCodes[1],
        tutorProfileId,
        subject: SUBJECT,
        gradeLevel: "GRADE_11",
        description: "Scheduled demo class with no test activity.",
        maxStudents: 5,
        status: "SCHEDULED",
        topics: { create: [{ topic: UNTESTED_TOPIC }] },
        enrollments: { create: [{ learnerId: learner.id, enrolledAt: new Date(now - 2 * DAY_MS) }] },
        sessions: {
          create: { topic: UNTESTED_TOPIC, scheduledAt: upcomingSessionAt, duration: 60, status: "SCHEDULED" },
        },
      },
    });

    return { tutorUserId: tutorUser.id, learnerId: learner.id, testedClassId: testedClass.id, scheduledClassId: scheduledClass.id };
  }, TRANSACTION_OPTIONS);

  console.log("Created defense demo data:", result);
  console.log(`Log in as ${TUTOR_EMAIL} or ${LEARNER_EMAIL} with password ${PASSWORD}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
