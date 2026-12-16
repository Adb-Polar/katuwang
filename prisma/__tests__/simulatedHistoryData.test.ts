import { describe, expect, it } from "vitest";
import type { GradeLevel } from "@prisma/client";
import { SUBJECT_CATALOG } from "../../src/lib/subjectCatalog";
import { gradeNumber } from "../../src/lib/gradeLevels";
import { loadQuestionBank } from "../questionBankData";
import { isSeedEmail } from "../curriculumDemoData";
import { SIM_SCALE, generateSimulatedHistory, isSimEmail, simEmail, type SimInput } from "../simulatedHistoryData";

const NOW = new Date("2026-12-16T04:00:00Z");
const topics = SUBJECT_CATALOG.flatMap((s) => s.topics.map((t) => ({ subject: s.slug, topic: t.name, gradeLevels: t.gradeLevels as GradeLevel[] })));
const bank = loadQuestionBank().questions.map((q) => ({
  id: q.id, subject: q.subject, topic: q.topic,
  options: q.options.map((o, i) => ({ id: `${q.id}-o${i}`, isCorrect: o.isCorrect })),
}));
const input: SimInput = { now: NOW, topics, bank, adminId: "admin-1", passwordHash: "hash", idStart: { tutor: 41, learner: 101, classCode: 7 } };
const rows = generateSimulatedHistory(input);
const t = (d: Date | string | null | undefined) => new Date(d as Date).getTime();

describe("generateSimulatedHistory", () => {
  it("returns the same rows for the same input", () => {
    expect(generateSimulatedHistory(input)).toEqual(rows);
  });

  it("creates the planned number of accounts and classes, with IDs from the reserved counters", () => {
    expect(rows.users.filter((u) => u.role === "STUDENT_TUTOR")).toHaveLength(SIM_SCALE.tutors);
    expect(rows.users.filter((u) => u.role === "STUDENT_LEARNER")).toHaveLength(SIM_SCALE.learners);
    expect(rows.classes).toHaveLength(SIM_SCALE.classes);
    expect(rows.users.map((u) => u.anonymousId)).toContain("TUT-0041");
    expect(rows.users.map((u) => u.anonymousId)).toContain("STU-0250");
    expect(rows.classes[0].code).toBe("C-0007");
    expect(rows.enrollments.length).toBeGreaterThan(400);
  });

  it("uses emails the curriculum rebuild never claims", () => {
    expect(rows.users.every((u) => isSimEmail(u.email) && !isSeedEmail(u.email))).toBe(true);
    expect(simEmail("tutor", 1)).toBe("sim.tutor.001@sim.katuwang.test");
  });

  it("gives every row of a table a unique id", () => {
    for (const [table, list] of Object.entries(rows)) {
      const ids = (list as { id?: string }[]).map((r) => r.id);
      expect(new Set(ids).size, table).toBe(ids.length);
    }
  });

  it("keeps compound keys unique", () => {
    const unique = (keys: string[]) => expect(new Set(keys).size).toBe(keys.length);
    unique(rows.enrollments.map((e) => `${e.classId}/${e.learnerId}`));
    unique(rows.topicCertifications.map((c) => `${c.tutorProfileId}/${c.subject}/${c.topic}`));
    unique(rows.sessionTestAttempts.map((a) => `${a.sessionTestId}/${a.learnerId}/${a.kind}`));
    unique(rows.assessmentAttempts.map((a) => `${a.tutorProfileId}/${a.subject}/${a.topic}/${a.attemptNo}`));
  });

  it("only lets tutors teach certified topics at or below their own grade", () => {
    const tutorOf = new Map(rows.tutorProfiles.map((p) => [p.id, rows.users.find((u) => u.id === p.userId)!]));
    for (const cls of rows.classes) {
      const tutor = tutorOf.get(cls.tutorProfileId)!;
      const topic = rows.classTopics.find((ct) => ct.classId === cls.id)!.topic;
      expect(gradeNumber(cls.gradeLevel)).toBeLessThanOrEqual(gradeNumber(tutor.gradeLevel));
      expect(tutor.status).toBe("ACTIVE");
      const cert = rows.topicCertifications.find((c) => c.tutorProfileId === cls.tutorProfileId && c.subject === cls.subject && c.topic === topic)!;
      expect(cert.status).toBe("CERTIFIED");
      expect(t(cert.certifiedAt)).toBeLessThan(t(cls.createdAt));
    }
  });

  it("fills classes within capacity, with active learners of the class's grade who enrolled before it started", () => {
    const userOf = new Map(rows.users.map((u) => [u.id, u]));
    for (const cls of rows.classes) {
      const enrolled = rows.enrollments.filter((e) => e.classId === cls.id);
      expect(enrolled.length).toBeLessThanOrEqual(cls.maxStudents!);
      const firstStart = Math.min(...rows.classSessions.filter((s) => s.classId === cls.id).map((s) => t(s.scheduledAt)));
      for (const e of enrolled) {
        const learner = userOf.get(e.learnerId)!;
        expect(learner.gradeLevel).toBe(cls.gradeLevel);
        expect(learner.status).toBe("ACTIVE");
        expect(t(e.enrolledAt)).toBeGreaterThanOrEqual(t(learner.createdAt));
        expect(t(e.enrolledAt)).toBeLessThan(firstStart);
        expect(t(e.enrolledAt)).toBeLessThanOrEqual(NOW.getTime());
      }
    }
  });

  it("marks classes and sessions by whether they have happened", () => {
    for (const cls of rows.classes) {
      const sessions = rows.classSessions.filter((s) => s.classId === cls.id);
      if (cls.status === "COMPLETED") {
        expect(sessions.every((s) => s.status === "COMPLETED")).toBe(true);
        expect(t(cls.completedAt)).toBeLessThanOrEqual(NOW.getTime());
      }
      if (cls.status === "SCHEDULED") expect(sessions.some((s) => s.status === "SCHEDULED")).toBe(true);
      for (const s of sessions.filter((s) => s.status === "COMPLETED")) expect(t(s.scheduledAt)).toBeLessThan(NOW.getTime());
    }
  });

  it("only tests completed sessions, and attempts fall inside the test windows", () => {
    const sessionOf = new Map(rows.classSessions.map((s) => [s.id, s]));
    for (const test of rows.sessionTests) {
      expect(sessionOf.get(test.sessionId)!.status).toBe("COMPLETED");
      for (const a of rows.sessionTestAttempts.filter((a) => a.sessionTestId === test.id)) {
        if (a.kind === "PRE") expect(t(a.startedAt)).toBeLessThan(t(test.pretestClosedAt));
        if (a.kind === "POST") expect(t(a.startedAt)).toBeGreaterThanOrEqual(t(test.posttestOpenedAt));
        expect(t(a.submittedAt)).toBeLessThanOrEqual(NOW.getTime() + 15 * 60_000);
        const items = rows.sessionTestAttemptItems.filter((i) => i.attemptId === a.id);
        expect(items).toHaveLength(a.totalQuestions);
        expect(items.filter((i) => i.isCorrect)).toHaveLength(a.correctCount!);
      }
    }
    expect(rows.sessionTests.length).toBeGreaterThan(0);
  });

  it("shows learning gains: post-test scores average above pre-test", () => {
    const avg = (kind: "PRE" | "POST") => {
      const list = rows.sessionTestAttempts.filter((a) => a.kind === kind);
      return list.reduce((n, a) => n + a.scorePercent!, 0) / list.length;
    };
    expect(avg("POST") - avg("PRE")).toBeGreaterThan(10);
  });

  it("links request-born classes to a learner enrolled in a class of the same subject and grade", () => {
    const linked = rows.topicRequests.filter((r) => r.fulfilledClassId);
    expect(linked.length).toBeGreaterThan(10);
    for (const r of linked) {
      const cls = rows.classes.find((c) => c.id === r.fulfilledClassId)!;
      expect(cls.subject).toBe(r.subject);
      expect(cls.gradeLevel).toBe(r.gradeLevel);
      expect(r.status).toBe(cls.status === "COMPLETED" ? "FULFILLED" : "ENROLLED");
      expect(rows.enrollments.some((e) => e.classId === cls.id && e.learnerId === r.learnerId)).toBe(true);
      expect(t(r.createdAt)).toBeLessThan(t(cls.createdAt));
    }
    expect(rows.topicRequests).toHaveLength(SIM_SCALE.topicRequests);
  });

  it("has nothing dated in the future except scheduled sessions", () => {
    const limit = NOW.getTime();
    for (const list of [rows.users, rows.classes, rows.enrollments, rows.topicRequests, rows.reports, rows.notifications]) {
      for (const r of list as { createdAt?: Date | string; enrolledAt?: Date | string }[]) expect(t(r.createdAt ?? r.enrolledAt)).toBeLessThanOrEqual(limit);
    }
    for (const n of rows.notifications) if (n.readAt) expect(t(n.readAt)).toBeLessThanOrEqual(limit);
  });

  it("still builds classes and enrollments without a question bank", () => {
    const noBank = generateSimulatedHistory({ ...input, bank: [] });
    expect(noBank.classes).toHaveLength(SIM_SCALE.classes);
    expect(noBank.sessionTests).toHaveLength(0);
    expect(noBank.assessmentAttempts).toHaveLength(0);
    expect(noBank.topicCertifications.filter((c) => c.status === "CERTIFIED").every((c) => c.approvalMethod === "MANUAL")).toBe(true);
  });
});
