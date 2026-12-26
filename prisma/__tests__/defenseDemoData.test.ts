import { describe, expect, it } from "vitest";
import { SUBJECT_CATALOG } from "../../src/lib/subjectCatalog";
import { isSeedEmail } from "../curriculumDemoData";
import { isSimEmail } from "../simulatedHistoryData";
import { DEMO_BANK } from "../defenseDemoQuestions";
import {
  CLASS_KEYS, DEMO_ID_COUNTS, DEMO_SUBJECT, LIVE_QUIZ_TOPIC, MAX_DAYS_AHEAD, buildDefenseDemo, demoEmail, isDemoEmail,
  resolveDefenseAt, type DemoIds,
} from "../defenseDemoData";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const NOW = new Date("2026-12-26T01:00:00Z"); // 09:00 in Manila
const DEFENSE = new Date(NOW.getTime() + 3 * DAY);
const ids: DemoIds = {
  admins: ["ADM-0101", "ADM-0102"], tutors: ["TUT-0201", "TUT-0202"],
  learners: ["STU-0301", "STU-0302", "STU-0303", "STU-0304", "STU-0305"],
  classCodes: CLASS_KEYS.map((_, i) => `C-${String(900 + i).padStart(4, "0")}`),
};
const rows = buildDefenseDemo({ now: NOW, defenseAt: DEFENSE, passwordHash: "hash", ids });
const t = (d: Date | string | null | undefined) => new Date(d as Date).getTime();
const user = (local: string) => rows.users.find((u) => u.email === demoEmail(local))!;
const classByCode = (i: number) => rows.classes.find((c) => c.code === ids.classCodes[i])!;
const classOf = (key: (typeof CLASS_KEYS)[number]) => classByCode(CLASS_KEYS.indexOf(key));
const sessionsOf = (classId: string | undefined) => rows.classSessions.filter((s) => s.classId === classId);

describe("buildDefenseDemo", () => {
  it("returns the same rows for the same input", () => {
    expect(buildDefenseDemo({ now: NOW, defenseAt: DEFENSE, passwordHash: "hash", ids })).toEqual(rows);
  });

  it("refuses the wrong number of reserved IDs", () => {
    expect(() => buildDefenseDemo({ now: NOW, defenseAt: DEFENSE, passwordHash: "h", ids: { ...ids, learners: ids.learners.slice(1) } })).toThrow(/reserved learners/);
    expect(DEMO_ID_COUNTS).toEqual({ admins: 2, tutors: 2, learners: 5, classCodes: CLASS_KEYS.length });
  });

  it("uses only demo emails that no other seed claims or removes", () => {
    for (const email of [...rows.users.map((u) => u.email), ...rows.contactMessages.map((m) => m.email)]) {
      expect(isDemoEmail(email)).toBe(true);
      expect(isSeedEmail(email)).toBe(false);
      expect(isSimEmail(email)).toBe(false);
    }
  });

  it("gives every row of a table a unique id", () => {
    for (const list of Object.values(rows)) {
      const rowIds = list.map((r: { id?: string }) => r.id);
      expect(new Set(rowIds).size).toBe(rowIds.length);
    }
  });

  it("creates one main account per role, each able to sign in", () => {
    expect(user("demo.admin").role).toBe("SUPER_ADMIN");
    expect(user("demo.tutor").role).toBe("STUDENT_TUTOR");
    expect(user("demo.learner").role).toBe("STUDENT_LEARNER");
    for (const local of ["demo.admin", "demo.tutor", "demo.learner"]) {
      expect(user(local)).toMatchObject({ status: "ACTIVE", consentGiven: true });
      expect(user(local).emailVerifiedAt).toBeTruthy();
    }
    expect(user("demo.pending").status).toBe("PENDING");
    expect(rows.tutorProfiles.map((p) => p.userId).sort()).toEqual([user("demo.tutor").id, user("demo.tutor2").id].sort());
  });

  it("enrolls the main learner in the main tutor's classes", () => {
    const tutorProfile = rows.tutorProfiles.find((p) => p.userId === user("demo.tutor").id)!.id;
    const tutorClassIds = new Set(rows.classes.filter((c) => c.tutorProfileId === tutorProfile).map((c) => c.id));
    const joined = rows.enrollments.filter((e) => e.learnerId === user("demo.learner").id && tutorClassIds.has(e.classId));
    expect(joined.length).toBeGreaterThanOrEqual(4);
  });

  it("puts every class on a Grade 12 subject topic that exists in the catalog", () => {
    const subject = SUBJECT_CATALOG.find((s) => s.slug === DEMO_SUBJECT)!;
    const topics = new Set(subject.topics.map((tp) => tp.name));
    expect(subject.gradeLevels).toContain("GRADE_12");
    expect(rows.classes.every((c) => c.subject === DEMO_SUBJECT && c.gradeLevel === "GRADE_12")).toBe(true);
    for (const row of [...rows.classTopics, ...rows.classSessions, ...rows.topicCertifications, ...rows.questionRequests, ...rows.topicRequestTopics]) {
      expect(topics.has(row.topic)).toBe(true);
    }
  });

  it("places past rows before now and future sessions after the defense", () => {
    for (const s of rows.classSessions) {
      if (s.status === "COMPLETED") expect(t(s.scheduledAt)).toBeLessThan(NOW.getTime());
    }
    for (const a of [...rows.sessionTestAttempts, ...rows.assessmentAttempts]) expect(t(a.submittedAt)).toBeLessThan(NOW.getTime());
    for (const n of rows.notifications) expect(t(n.createdAt)).toBeLessThan(NOW.getTime());
    for (const key of ["B", "D", "H", "I"] as const) {
      for (const s of sessionsOf(classOf(key).id).filter((x) => x.status === "SCHEDULED")) expect(t(s.scheduledAt)).toBeGreaterThan(DEFENSE.getTime());
    }
  });

  it("offers browsable classes the learner can join live: published, every session ahead, free seats", () => {
    for (const key of ["H", "I"] as const) {
      const c = classOf(key);
      const enrolled = rows.enrollments.filter((e) => e.classId === c.id && !e.withdrawnAt);
      expect(c.status).toBe("SCHEDULED");
      expect(c.published ?? true).toBe(true);
      expect(enrolled.length).toBeLessThan(c.maxStudents!);
      expect(enrolled.some((e) => e.learnerId === user("demo.learner").id)).toBe(false);
      expect(sessionsOf(c.id).every((s) => t(s.scheduledAt) > DEFENSE.getTime())).toBe(true);
    }
  });

  it("does not schedule overlapping sessions for the main learner once they join a browsable class", () => {
    const learnerClasses = new Set([...rows.enrollments.filter((e) => e.learnerId === user("demo.learner").id && !e.withdrawnAt).map((e) => e.classId), classOf("H").id, classOf("I").id]);
    const slots = rows.classSessions.filter((s) => learnerClasses.has(s.classId) && s.status === "SCHEDULED").map((s) => [t(s.scheduledAt), t(s.scheduledAt) + s.duration * 60_000]);
    for (const [i, a] of slots.entries()) for (const b of slots.slice(i + 1)) expect(a[1] <= b[0] || b[1] <= a[0]).toBe(true);
  });

  it("gives the tutor dashboard at least 3 learners with paired pre/post results on one test", () => {
    const byTest = new Map<string, Map<string, Set<string>>>();
    for (const a of rows.sessionTestAttempts) {
      const learners = byTest.get(a.sessionTestId) ?? new Map<string, Set<string>>();
      learners.set(a.learnerId, (learners.get(a.learnerId) ?? new Set()).add(a.kind));
      byTest.set(a.sessionTestId, learners);
    }
    const paired = Math.max(...[...byTest.values()].map((m) => [...m.values()].filter((k) => k.has("PRE") && k.has("POST")).length));
    expect(paired).toBeGreaterThanOrEqual(3);
  });

  it("leaves a pre-test and a post-test for the main learner to take live", () => {
    const learnerId = user("demo.learner").id;
    const tests = rows.sessionTests.filter((st) => st.status === "PUBLISHED");
    const preOpen = tests.find((st) => !st.pretestClosedAt && !rows.sessionTestAttempts.some((a) => a.sessionTestId === st.id && a.learnerId === learnerId));
    const postOpen = tests.find((st) => st.posttestOpenedAt && !rows.sessionTestAttempts.some((a) => a.sessionTestId === st.id && a.learnerId === learnerId && a.kind === "POST"));
    expect(preOpen).toBeTruthy();
    expect(postOpen).toBeTruthy();
    expect(rows.sessionTests.some((st) => st.status === "DRAFT")).toBe(true);
  });

  it("keeps open topic requests open past the defense", () => {
    const open = rows.topicRequests.filter((r) => r.status === "OPEN");
    expect(open.length).toBeGreaterThanOrEqual(2);
    expect(open.every((r) => t(r.expiresAt) > DEFENSE.getTime())).toBe(true);
    expect(open.some((r) => r.directedTutorProfileId)).toBe(true);
    expect(new Set(rows.topicRequests.map((r) => r.status))).toEqual(new Set(["OPEN", "ACCEPTED", "ENROLLED", "FULFILLED", "CANCELLED"]));
  });

  it("covers every status the portals show", () => {
    expect(new Set(rows.classes.map((c) => c.status))).toEqual(new Set(["SCHEDULED", "COMPLETED", "CANCELLED", "SUSPENDED", "BANNED"]));
    expect(new Set(rows.topicCertifications.map((c) => c.status))).toEqual(new Set(["CERTIFIED", "PENDING", "REJECTED"]));
    expect(new Set(rows.assessmentAttempts.map((a) => a.status))).toEqual(new Set(["PASSED", "FAILED"]));
    expect(new Set(rows.reports.map((r) => r.status))).toEqual(new Set(["PENDING", "RESOLVED", "DISMISSED"]));
    expect(new Set(rows.reports.map((r) => r.targetType))).toEqual(new Set(["TUTOR", "CLASS", "LEARNER"]));
    expect(new Set(rows.classAppeals.map((a) => a.status))).toEqual(new Set(["PENDING", "REJECTED"]));
    expect(new Set(rows.questionRequests.map((q) => q.status))).toEqual(new Set(["OPEN", "RESOLVED", "DISMISSED"]));
    expect(new Set(rows.gradeChangeRequests.map((g) => g.status))).toEqual(new Set(["PENDING", "APPROVED", "REJECTED", "CANCELLED"]));
    expect(new Set(rows.contactMessages.map((m) => m.status))).toEqual(new Set(["OPEN", "HANDLED"]));
    expect(new Set(rows.certificates.map((c) => c.emailStatus))).toEqual(new Set(["SENT", "FAILED"]));
    expect(new Set(rows.sessionTests.map((st) => st.status))).toEqual(new Set(["DRAFT", "PUBLISHED", "CLOSED"]));
    expect(rows.classRecommendations).toHaveLength(1);
    expect(rows.auditLogs.length).toBeGreaterThanOrEqual(10);
  });

  it("makes the pending certification approvable: its passing attempt uses only qualifying questions", () => {
    const pending = rows.topicCertifications.find((c) => c.status === "PENDING")!;
    const attempt = rows.assessmentAttempts.find((a) => a.id === pending.qualifyingAttemptId)!;
    expect(attempt).toMatchObject({ status: "PASSED", certificationEligible: true });
    expect(attempt.scorePercent).toBeGreaterThanOrEqual(attempt.passPercent);
    const qualifying = new Set(rows.questions.filter((q) => q.origin === "BANK" && q.reviewStatus === "APPROVED" && q.qualificationReviewerId && q.qualificationEvidence).map((q) => q.id));
    const items = rows.assessmentAttemptItems.filter((i) => i.attemptId === attempt.id);
    expect(items).toHaveLength(attempt.questionCount);
    expect(items.every((i) => qualifying.has(i.questionId))).toBe(true);
  });

  it("leaves the live quiz topic uncertified, with at least 5 qualifying questions", () => {
    expect(rows.topicCertifications.some((c) => c.topic === LIVE_QUIZ_TOPIC && c.tutorProfileId === rows.tutorProfiles[0].id)).toBe(false);
    expect(DEMO_BANK[LIVE_QUIZ_TOPIC].length).toBeGreaterThanOrEqual(5);
    expect(rows.questions.filter((q) => q.topic === LIVE_QUIZ_TOPIC && q.reviewStatus === "APPROVED")).toHaveLength(DEMO_BANK[LIVE_QUIZ_TOPIC].length);
  });

  it("shows no internal tag in question text the panel will read", () => {
    expect(rows.questions.some((q) => q.prompt.includes("[Defense demo]") || /defense demo/i.test(q.qualificationEvidence ?? ""))).toBe(false);
  });

  it("gives each question exactly one correct option", () => {
    for (const q of rows.questions) {
      const options = rows.options.filter((o) => o.questionId === q.id);
      expect(options).toHaveLength(4);
      expect(options.filter((o) => o.isCorrect)).toHaveLength(1);
    }
  });

  it("links every notification to a seeded row", () => {
    const known = new Set(Object.values(rows).flatMap((list) => list.map((r: { id?: string }) => r.id)));
    for (const n of rows.notifications) {
      const linked = (n.link ?? "").match(/d[0-9a-f]{24}/g) ?? [];
      for (const id of linked) expect(known.has(id)).toBe(true);
    }
  });
});

describe("resolveDefenseAt", () => {
  it("defaults to now", () => {
    expect(resolveDefenseAt(NOW)).toBe(NOW);
  });

  it("accepts a time within the allowed window", () => {
    expect(resolveDefenseAt(NOW, "2026-12-28T09:00+08:00").toISOString()).toBe("2026-12-28T01:00:00.000Z");
  });

  it("rejects a time more than the allowed days ahead, in the past, or unparseable", () => {
    expect(() => resolveDefenseAt(NOW, new Date(NOW.getTime() + (MAX_DAYS_AHEAD + 1) * DAY).toISOString())).toThrow(/days away/);
    expect(() => resolveDefenseAt(NOW, new Date(NOW.getTime() - 2 * HOUR).toISOString())).toThrow(/past/);
    expect(() => resolveDefenseAt(NOW, "next friday")).toThrow(/not a date/);
  });
});
