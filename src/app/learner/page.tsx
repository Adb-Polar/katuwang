import { redirect } from "next/navigation";
import { getActiveServerSession } from "@/lib/serverSession";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { addDays, formatDate, formatDateTime, SCHOOL_TIME_ZONE_LABEL } from "@/lib/datetime";
import WeekDayRail, { groupByDay } from "@/components/schedule/WeekDayRail";
import TopicsToReview from "@/components/learner/TopicsToReview";
import DumbbellChart from "@/components/charts/DumbbellChart";
import MiniBarChart from "@/components/charts/MiniBarChart";
import { getLearnerAnalytics } from "@/lib/analytics/learner";
import { WEAK_SCORE_THRESHOLD } from "@/lib/analytics/constants";
import { signed } from "@/lib/reports/format";
import { subjectDisplayLabel } from "@/lib/displayLabels";

export const metadata = {
  title: "Learner Portal | Katuwang",
};

const SESSION_SELECT = {
  id: true,
  topic: true,
  scheduledAt: true,
  duration: true,
  class: { select: { id: true, subject: true } },
} as const;

const learnerClassHref = (classId: string) => `/learner/classes/${classId}?from=browse`;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function LearnerDashboard() {
  const session = await getActiveServerSession();
  if (!session) redirect("/login");
  const learnerId = session!.user.id;

  const now = new Date();
  const weekAhead = addDays(now, 7);
  const enrolled = { enrollments: { some: { learnerId, withdrawnAt: null } } };

  const [enrolledCount, openRequestCount, upcomingSessions, weeklySessions, analytics, certificateCount, latestCertificate] =
    await Promise.all([
      prisma.classEnrollment.count({ where: { learnerId, withdrawnAt: null } }),
      prisma.topicRequest.count({ where: { learnerId, status: "OPEN", expiresAt: { gt: now } } }),
      // The next sessions, also when nothing is scheduled this week: "your next session is …".
      prisma.classSession.findMany({
        where: { status: "SCHEDULED", scheduledAt: { gt: now }, class: enrolled },
        orderBy: { scheduledAt: "asc" },
        take: 3,
        select: SESSION_SELECT,
      }),
      prisma.classSession.findMany({
        where: { status: "SCHEDULED", scheduledAt: { gt: now, lte: weekAhead }, class: enrolled },
        orderBy: { scheduledAt: "asc" },
        select: SESSION_SELECT,
      }),
      getLearnerAnalytics(learnerId, now),
      prisma.completionCertificate.count({ where: { learnerId } }),
      prisma.completionCertificate.findFirst({ where: { learnerId }, orderBy: { issuedAt: "desc" }, select: { issuedAt: true } }),
    ]);

  const days = groupByDay(weeklySessions);
  const laterDays = groupByDay(upcomingSessions);
  const nextSession = upcomingSessions[0];
  const { summary, byTopic, weakTopics, activity } = analytics;
  const hasTests = byTopic.length > 0;
  const subjects = [...new Set(byTopic.map((t) => t.subject))].map((s) => ({ value: s, label: subjectDisplayLabel(s) }));
  const joinedInPeriod = activity.reduce((sum, p) => sum + p.classesJoined, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Learner Portal"
        title="Dashboard"
        subtitle={`Your week ahead and how your scores are moving. Times are in ${SCHOOL_TIME_ZONE_LABEL}.`}
        actions={
          <>
            <Link href="/learner/match" className="btn btn-outline min-h-11">Auto match</Link>
            <Link href="/learner/classes" className="btn btn-primary min-h-11">Browse classes</Link>
          </>
        }
      />

      <section aria-label="Your numbers" className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Average gain"
          value={summary.avgGain == null ? "—" : `${signed(summary.avgGain)} pts`}
          hint={summary.paired > 0 ? `Pre-test to post-test, ${plural(summary.paired, "session", "sessions")}` : "Take both tests of a session"}
          tone={summary.avgGain == null ? "default" : summary.avgGain < 0 ? "error" : "success"}
          href="/learner/progress"
        />
        <StatCard
          label="Sessions this week"
          value={weeklySessions.length}
          hint={nextSession ? `Next: ${formatDateTime(nextSession.scheduledAt)}` : "Nothing scheduled"}
        />
        <StatCard
          label="Enrolled classes"
          value={enrolledCount}
          hint={plural(openRequestCount, "open class request", "open class requests")}
          href="/learner/my-classes"
        />
        <StatCard
          label="Topics to review"
          value={weakTopics.length}
          hint={`Latest score under ${WEAK_SCORE_THRESHOLD}%`}
          tone={weakTopics.length > 0 ? "error" : "default"}
        />
      </section>

      {/* Two column stacks on wide screens, so a short card never leaves a gap beside a tall one.
          On phones the left column comes first. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="this-week" className="kt-card">
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-(--kt-border)">
              <h2 id="this-week" className="font-serif text-xl font-medium">
                This week
              </h2>
              <Link href="/learner/my-classes" className="link link-hover text-primary text-sm">
                My classes
              </Link>
            </div>

            {days.length > 0 ? (
              <WeekDayRail days={days} now={now} hrefFor={learnerClassHref} />
            ) : laterDays.length > 0 ? (
              <>
                <p className="px-5 pt-5 text-(--kt-muted)">Nothing scheduled in the next 7 days. Your next sessions:</p>
                <WeekDayRail days={laterDays} now={now} hrefFor={learnerClassHref} />
              </>
            ) : (
              <p className="px-5 py-6">
                No sessions yet.{" "}
                <Link href="/learner/classes" className="link text-primary">
                  Browse classes
                </Link>{" "}
                to enroll in one.
              </p>
            )}
          </section>
          <DumbbellChart
            title="Pre-test to post-test, by topic"
            subtitle="Your own scores only, largest gain first."
            rows={byTopic.map((t) => ({
              key: `${t.subject}::${t.topic}`,
              label: t.topic ?? "",
              sublabel: subjectDisplayLabel(t.subject),
              group: t.subject,
              pre: t.avgPre,
              post: t.avgPost,
              gain: t.avgGain,
            }))}
            groups={subjects}
            groupLabel="Subject"
            missingLabel="Take both tests to compare"
            emptyHint="No test results yet. Take a session's pre-test and post-test to see your scores here."
          />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <TopicsToReview topics={weakTopics} hasTests={hasTests} />
          <MiniBarChart
            title="Activity"
            subtitle="Sessions held in your classes, last 6 months"
            bars={activity.map((p) => ({ key: p.key, label: p.label.slice(0, 3), value: p.sessions }))}
            valueHeader="Sessions"
            emptyHint="No sessions in the last 6 months."
            footer={
              <p className="text-xs text-(--kt-muted)">
                {joinedInPeriod > 0 && `Joined ${plural(joinedInPeriod, "class", "classes")} in this period. `}
                Counts completed sessions while you were enrolled; attendance is not recorded.
              </p>
            }
          />
          <section aria-labelledby="certificates" className="kt-card flex items-center justify-between gap-3 px-5 py-4">
            <div>
              <h2 id="certificates" className="font-serif text-lg font-medium">Certificates</h2>
              <p className="text-sm text-(--kt-muted)">
                {certificateCount === 0
                  ? "Complete a class to earn your first."
                  : `${certificateCount} earned${latestCertificate ? ` · latest ${formatDate(latestCertificate.issuedAt)}` : ""}`}
              </p>
            </div>
            <Link href="/learner/certificates" className="btn btn-ghost btn-sm min-h-11 text-primary">
              View all
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
