import { prisma } from "@/lib/prisma";
import { avg } from "@/lib/reports/format";
import { getLearnerProgress, type LearnerProgressRow } from "@/lib/progress/learner";
import { bucketIndex, lastMonths, type Bucket } from "./buckets";
import { WEAK_SCORE_THRESHOLD } from "./constants";

export const ACTIVITY_MONTHS = 6;

type ScoreRow = Pick<LearnerProgressRow, "subject" | "topic" | "scheduledAt" | "preScore" | "postScore">;

export interface MasteryRow {
  subject: string;
  /** Present on per-topic rows only. */
  topic?: string;
  avgPre: number | null;
  avgPost: number | null;
  /** Average post − pre over sessions where both tests were taken. */
  avgGain: number | null;
  /** Sessions where at least one of the two tests was taken. */
  tests: number;
}

export interface WeakTopic {
  subject: string;
  topic: string;
  latestScore: number;
  latestKind: "PRE" | "POST";
}

export type ActivityPoint = {
  key: string;
  label: string;
  /** Completed sessions of classes the learner was enrolled in at the time. */
  sessions: number;
  classesJoined: number;
};

export interface LearnerSummary {
  /** Average post − pre over every session where both tests were taken. */
  avgGain: number | null;
  /** Sessions where both tests were taken. */
  paired: number;
}

export interface LearnerAnalytics {
  summary: LearnerSummary;
  byTopic: MasteryRow[];
  weakTopics: WeakTopic[];
  activity: ActivityPoint[];
}

const taken = (r: ScoreRow) => r.preScore != null || r.postScore != null;

function mastery(rows: ScoreRow[]): Omit<MasteryRow, "subject" | "topic"> {
  const pre = rows.flatMap((r) => (r.preScore == null ? [] : [r.preScore]));
  const post = rows.flatMap((r) => (r.postScore == null ? [] : [r.postScore]));
  const gains = rows.flatMap((r) => (r.preScore != null && r.postScore != null ? [r.postScore - r.preScore] : []));
  return { avgPre: avg(pre), avgPost: avg(post), avgGain: avg(gains), tests: rows.length };
}

function groupBy<T>(rows: T[], keyOf: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const key = keyOf(row);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return groups;
}

/** Overall gain across all of the learner's sessions, for the dashboard's number tile. */
export function buildSummary(series: ScoreRow[]): LearnerSummary {
  const { avgGain } = mastery(series);
  return { avgGain, paired: series.filter((r) => r.preScore != null && r.postScore != null).length };
}

/** Average pre, post and gain per topic (largest gain first), from the learner's own test scores. */
export function buildTopicMastery(series: ScoreRow[]): MasteryRow[] {
  const scored = series.filter(taken);
  const byTopic = [...groupBy(scored, (r) => `${r.subject}\u0000${r.topic}`)].map(([, rows]) => ({
    subject: rows[0].subject,
    topic: rows[0].topic,
    ...mastery(rows),
  }));
  return byTopic.sort(
    (a, b) => (b.avgGain ?? -Infinity) - (a.avgGain ?? -Infinity) || (a.topic ?? "").localeCompare(b.topic ?? ""),
  );
}

/**
 * Topics whose most recent score is under {@link WEAK_SCORE_THRESHOLD}, lowest first.
 * The most recent score is the post-test when it was taken, otherwise the pre-test.
 */
export function buildWeakTopics(series: ScoreRow[]): WeakTopic[] {
  const scored = series.filter(taken);
  const latest = [...groupBy(scored, (r) => `${r.subject}\u0000${r.topic}`).values()].map((rows) =>
    rows.reduce((a, b) => (new Date(b.scheduledAt) > new Date(a.scheduledAt) ? b : a)),
  );
  return latest
    .map((r) => ({
      subject: r.subject,
      topic: r.topic,
      latestScore: (r.postScore ?? r.preScore)!,
      latestKind: r.postScore != null ? ("POST" as const) : ("PRE" as const),
    }))
    .filter((t) => t.latestScore < WEAK_SCORE_THRESHOLD)
    .sort((a, b) => a.latestScore - b.latestScore || a.topic.localeCompare(b.topic));
}

export interface EnrollmentActivity {
  enrolledAt: Date;
  withdrawnAt: Date | null;
  completedSessions: { scheduledAt: Date }[];
}

/** Per month: completed sessions held while the learner was enrolled, and classes they joined. */
export function buildActivity(enrollments: EnrollmentActivity[], months: Bucket[]): ActivityPoint[] {
  const points = months.map((m) => ({ key: m.key, label: m.label, sessions: 0, classesJoined: 0 }));
  for (const e of enrollments) {
    const joined = bucketIndex(months, e.enrolledAt);
    if (joined >= 0) points[joined].classesJoined++;
    for (const s of e.completedSessions) {
      const enrolledThen = s.scheduledAt >= e.enrolledAt && (!e.withdrawnAt || s.scheduledAt < e.withdrawnAt);
      const at = bucketIndex(months, s.scheduledAt);
      if (enrolledThen && at >= 0) points[at].sessions++;
    }
  }
  return points;
}

/**
 * Dashboard analytics for one learner. Double-blind like {@link getLearnerProgress}:
 * only the learner's own scores, no tutor identity and no class or cohort averages.
 */
export async function getLearnerAnalytics(learnerId: string, now = new Date()): Promise<LearnerAnalytics> {
  const months = lastMonths(now, ACTIVITY_MONTHS);
  const [{ series }, enrollments] = await Promise.all([
    getLearnerProgress(learnerId),
    prisma.classEnrollment.findMany({
      where: { learnerId },
      select: {
        enrolledAt: true,
        withdrawnAt: true,
        class: {
          select: {
            sessions: {
              where: { status: "COMPLETED", scheduledAt: { gte: months[0].start, lt: months[months.length - 1].end } },
              select: { scheduledAt: true },
            },
          },
        },
      },
    }),
  ]);

  return {
    summary: buildSummary(series),
    byTopic: buildTopicMastery(series),
    weakTopics: buildWeakTopics(series),
    activity: buildActivity(
      enrollments.map((e) => ({ enrolledAt: e.enrolledAt, withdrawnAt: e.withdrawnAt, completedSessions: e.class.sessions })),
      months,
    ),
  };
}
