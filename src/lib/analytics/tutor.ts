import { prisma } from "@/lib/prisma";
import { avg } from "@/lib/reports/format";
import { displayPrompt } from "@/lib/questionText";
import { bucketIndex, lastMonths, lastWeeks, type Bucket } from "./buckets";
import { MIN_SAMPLE } from "./constants";

export const HARDEST_QUESTION_LIMIT = 5;
export const TREND_MONTHS = 6;
export const WORKLOAD_WEEKS = 8;

const CLASS_STATUS_ORDER = ["SCHEDULED", "COMPLETED", "CANCELLED", "SUSPENDED", "BANNED"] as const;

// ─── Input shape (what the loader selects) ──────────────────────────────────

interface AttemptInput {
  learnerId: string;
  kind: "PRE" | "POST";
  scorePercent: number;
  items: { questionId: string; isCorrect: boolean | null }[];
}

interface SessionInput {
  topic: string;
  scheduledAt: Date;
  duration: number;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
  test: {
    status: "DRAFT" | "PUBLISHED" | "CLOSED";
    questions: { questionId: string; question: { prompt: string; topic: string } }[];
    /** SUBMITTED attempts only. */
    attempts: AttemptInput[];
  } | null;
}

export interface ClassInput {
  code: string;
  subject: string;
  status: string;
  maxStudents: number;
  enrollments: { enrolledAt: Date; withdrawnAt: Date | null }[];
  sessions: SessionInput[];
}

// ─── Output ─────────────────────────────────────────────────────────────────

export interface TopicEffectiveness {
  subject: string;
  topic: string;
  sessions: number;
  /** Learners who took both the pre-test and the post-test of a session (counted per session). */
  paired: number;
  /** Paired learners only, so post − pre matches the gain. All three are null when `paired` is under {@link MIN_SAMPLE}. */
  avgPre: number | null;
  avgPost: number | null;
  avgGain: number | null;
}

export interface HardQuestion {
  questionId: string;
  prompt: string;
  subject: string;
  topic: string;
  postAnswered: number;
  /** % of post-test answers that were correct. */
  postRate: number;
  /** Same question on the pre-test, when answered there at least {@link MIN_SAMPLE} times. */
  preRate: number | null;
}

export type MonthPoint = { key: string; label: string; enrollments: number; withdrawals: number };
export interface FillRate { code: string; subject: string; enrolled: number; capacity: number; rate: number }
export type WeekPoint = { key: string; label: string; sessions: number; hours: number };

export interface TutorSummary {
  /** Average post − pre over every learner who took both tests of a session; null under {@link MIN_SAMPLE}. */
  avgGain: number | null;
  paired: number;
  /** Completed sessions and hours in the current school month. */
  sessionsThisMonth: number;
  hoursThisMonth: number;
}

export interface TutorAnalytics {
  summary: TutorSummary;
  topicEffectiveness: TopicEffectiveness[];
  hardestQuestions: HardQuestion[];
  enrollmentTrend: MonthPoint[];
  classOutcomes: { status: string; count: number }[];
  fillRates: FillRate[];
  workload: WeekPoint[];
}

const published = (s: SessionInput) => s.test != null && s.test.status !== "DRAFT";
const toHours = (minutes: number) => Math.round((minutes / 60) * 10) / 10;

/** Pre and post score of each learner who submitted both tests of one session. */
function pairedScores(s: SessionInput): { pre: number; post: number }[] {
  const preBy = new Map(s.test!.attempts.filter((a) => a.kind === "PRE").map((a) => [a.learnerId, a.scorePercent]));
  return s.test!.attempts.flatMap((a) => {
    const pre = preBy.get(a.learnerId);
    return a.kind === "POST" && pre != null ? [{ pre, post: a.scorePercent }] : [];
  });
}
const percent = (part: number, whole: number) => Math.round((part / whole) * 100);

// ─── Builders (pure, unit-tested) ───────────────────────────────────────────

/** Average pre, post and gain per subject + topic across all of the tutor's session tests, largest gain first. */
export function buildTopicEffectiveness(classes: ClassInput[]): TopicEffectiveness[] {
  const groups = new Map<string, { subject: string; topic: string; sessions: number; pre: number[]; post: number[]; gains: number[] }>();
  for (const c of classes) {
    for (const s of c.sessions.filter(published)) {
      const key = `${c.subject}\u0000${s.topic}`;
      const g = groups.get(key) ?? { subject: c.subject, topic: s.topic, sessions: 0, pre: [], post: [], gains: [] };
      g.sessions++;
      for (const { pre, post } of pairedScores(s)) {
        g.pre.push(pre);
        g.post.push(post);
        g.gains.push(post - pre);
      }
      groups.set(key, g);
    }
  }
  return [...groups.values()]
    .map((g) => {
      const enough = g.gains.length >= MIN_SAMPLE;
      return {
        subject: g.subject,
        topic: g.topic,
        sessions: g.sessions,
        paired: g.gains.length,
        avgPre: enough ? avg(g.pre) : null,
        avgPost: enough ? avg(g.post) : null,
        avgGain: enough ? avg(g.gains) : null,
      };
    })
    .sort(
      (a, b) =>
        (b.avgGain ?? -Infinity) - (a.avgGain ?? -Infinity) ||
        a.subject.localeCompare(b.subject) ||
        a.topic.localeCompare(b.topic),
    );
}

/** The dashboard's number tiles: overall learner gain and this month's teaching. */
export function buildTutorSummary(classes: ClassInput[], month: Bucket): TutorSummary {
  const sessions = classes.flatMap((c) => c.sessions);
  const gains = sessions.filter(published).flatMap((s) => pairedScores(s).map((p) => p.post - p.pre));
  const thisMonth = sessions.filter((s) => s.status === "COMPLETED" && bucketIndex([month], s.scheduledAt) === 0);
  return {
    avgGain: gains.length >= MIN_SAMPLE ? avg(gains) : null,
    paired: gains.length,
    sessionsThisMonth: thisMonth.length,
    hoursThisMonth: toHours(thisMonth.reduce((sum, s) => sum + s.duration, 0)),
  };
}

/** Questions with the lowest post-test correct rate, among those answered at least {@link MIN_SAMPLE} times. */
export function buildHardestQuestions(classes: ClassInput[]): HardQuestion[] {
  const tally = new Map<string, { prompt: string; subject: string; topic: string; pre: [number, number]; post: [number, number] }>();
  for (const c of classes) {
    for (const s of c.sessions.filter(published)) {
      for (const q of s.test!.questions) {
        if (!tally.has(q.questionId)) {
          tally.set(q.questionId, {
            prompt: displayPrompt(q.question.prompt, q.question.topic),
            subject: c.subject,
            topic: q.question.topic,
            pre: [0, 0],
            post: [0, 0],
          });
        }
      }
      for (const a of s.test!.attempts) {
        for (const item of a.items) {
          const t = tally.get(item.questionId);
          if (!t || item.isCorrect == null) continue;
          const counts = a.kind === "PRE" ? t.pre : t.post;
          counts[0] += item.isCorrect ? 1 : 0;
          counts[1] += 1;
        }
      }
    }
  }
  return [...tally]
    .filter(([, t]) => t.post[1] >= MIN_SAMPLE)
    .map(([questionId, t]) => ({
      questionId,
      prompt: t.prompt,
      subject: t.subject,
      topic: t.topic,
      postAnswered: t.post[1],
      postRate: percent(t.post[0], t.post[1]),
      preRate: t.pre[1] >= MIN_SAMPLE ? percent(t.pre[0], t.pre[1]) : null,
    }))
    .sort((a, b) => a.postRate - b.postRate || b.postAnswered - a.postAnswered)
    .slice(0, HARDEST_QUESTION_LIMIT);
}

/** Enrollments and withdrawals per month across all of the tutor's classes. */
export function buildEnrollmentTrend(classes: ClassInput[], months: Bucket[]): MonthPoint[] {
  const points = months.map((m) => ({ key: m.key, label: m.label, enrollments: 0, withdrawals: 0 }));
  for (const e of classes.flatMap((c) => c.enrollments)) {
    const joined = bucketIndex(months, e.enrolledAt);
    if (joined >= 0) points[joined].enrollments++;
    const left = e.withdrawnAt ? bucketIndex(months, e.withdrawnAt) : -1;
    if (left >= 0) points[left].withdrawals++;
  }
  return points;
}

/** How many of the tutor's classes are in each status, in lifecycle order; empty statuses are left out. */
export function buildClassOutcomes(classes: ClassInput[]): { status: string; count: number }[] {
  return CLASS_STATUS_ORDER.map((status) => ({ status, count: classes.filter((c) => c.status === status).length })).filter(
    (o) => o.count > 0,
  );
}

/** Seats taken vs capacity for each class still running, fullest first. */
export function buildFillRates(classes: ClassInput[]): FillRate[] {
  return classes
    .filter((c) => c.status === "SCHEDULED" && c.maxStudents > 0)
    .map((c) => {
      const enrolled = c.enrollments.filter((e) => !e.withdrawnAt).length;
      return { code: c.code, subject: c.subject, enrolled, capacity: c.maxStudents, rate: percent(enrolled, c.maxStudents) };
    })
    .sort((a, b) => b.rate - a.rate || a.code.localeCompare(b.code));
}

/** Completed sessions and hours taught per week. */
export function buildWorkload(classes: ClassInput[], weeks: Bucket[]): WeekPoint[] {
  const minutes = weeks.map(() => 0);
  const sessions = weeks.map(() => 0);
  for (const s of classes.flatMap((c) => c.sessions)) {
    if (s.status !== "COMPLETED") continue;
    const at = bucketIndex(weeks, s.scheduledAt);
    if (at < 0) continue;
    sessions[at]++;
    minutes[at] += s.duration;
  }
  return weeks.map((w, i) => ({ key: w.key, label: w.label, sessions: sessions[i], hours: toHours(minutes[i]) }));
}

export function buildTutorAnalytics(classes: ClassInput[], now: Date): TutorAnalytics {
  const months = lastMonths(now, TREND_MONTHS);
  return {
    summary: buildTutorSummary(classes, months[months.length - 1]),
    topicEffectiveness: buildTopicEffectiveness(classes),
    hardestQuestions: buildHardestQuestions(classes),
    enrollmentTrend: buildEnrollmentTrend(classes, months),
    classOutcomes: buildClassOutcomes(classes),
    fillRates: buildFillRates(classes),
    workload: buildWorkload(classes, lastWeeks(now, WORKLOAD_WEEKS)),
  };
}

// ─── Loader ─────────────────────────────────────────────────────────────────

/**
 * Dashboard analytics for one tutor, over that tutor's own classes only.
 * Learners never appear by identity: every figure is a count or an average.
 */
export async function getTutorAnalytics(tutorProfileId: string, now = new Date()): Promise<TutorAnalytics> {
  const classes = await prisma.tutorClass.findMany({
    where: { tutorProfileId },
    select: {
      code: true,
      subject: true,
      status: true,
      maxStudents: true,
      enrollments: { select: { enrolledAt: true, withdrawnAt: true } },
      sessions: {
        select: {
          topic: true,
          scheduledAt: true,
          duration: true,
          status: true,
          test: {
            select: {
              status: true,
              questions: { select: { questionId: true, question: { select: { prompt: true, topic: true } } } },
              attempts: {
                where: { status: "SUBMITTED" },
                select: { learnerId: true, kind: true, scorePercent: true, items: { select: { questionId: true, isCorrect: true } } },
              },
            },
          },
        },
      },
    },
  });
  return buildTutorAnalytics(classes, now);
}
