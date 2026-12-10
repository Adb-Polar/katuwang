import { redirect } from "next/navigation";
import { getActiveServerSession } from "@/lib/serverSession";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Circle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { tutorPoolWhere } from "@/lib/topicRequestVisibility";
import { addDays, formatDateTime, SCHOOL_TIME_ZONE_LABEL } from "@/lib/datetime";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import ReportDownloadButtons from "@/components/reports/ReportDownloadButtons";
import WeekDayRail, { groupByDay } from "@/components/schedule/WeekDayRail";
import DumbbellChart from "@/components/charts/DumbbellChart";
import MiniBarChart from "@/components/charts/MiniBarChart";
import QuestionsToReteach from "@/components/tutor/QuestionsToReteach";
import ClassesCard from "@/components/tutor/ClassesCard";
import { getTutorAnalytics } from "@/lib/analytics/tutor";
import { MIN_SAMPLE } from "@/lib/analytics/constants";
import { signed } from "@/lib/reports/format";
import { subjectDisplayLabel } from "@/lib/displayLabels";

export const metadata = {
  title: "Tutor Portal | Katuwang",
};

const SESSION_SELECT = {
  id: true,
  topic: true,
  scheduledAt: true,
  duration: true,
  class: { select: { id: true, subject: true } },
} as const;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const tutorClassHref = (classId: string) => `/tutor/classes/${classId}`;

export default async function TutorDashboard() {
  const session = await getActiveServerSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session!.user.id },
    select: {
      status: true,
      statusReason: true,
      statusExpiresAt: true,
      tutorProfile: {
        select: {
          id: true,
          topicCertifications: { select: { subject: true, topic: true, status: true } },
          classes: { select: { status: true, _count: { select: { enrollments: { where: { withdrawnAt: null } } } } } },
        },
      },
    },
  });

  const tutorProfile = user?.tutorProfile;
  const classes = tutorProfile?.classes ?? [];
  const certifications = tutorProfile?.topicCertifications ?? [];
  const certifiedTopics = certifications
    .filter((c) => c.status === "CERTIFIED")
    .map(({ subject, topic }) => ({ subject, topic }));
  const pendingCount = certifications.filter((c) => c.status === "PENDING").length;

  const now = new Date();
  const ownSessions = { status: "SCHEDULED" as const, class: { tutorProfileId: tutorProfile?.id } };
  const [openRequestCount, upcomingSessions, weeklySessions, analytics] = tutorProfile
    ? await Promise.all([
        prisma.topicRequest.count({ where: tutorPoolWhere(tutorProfile.id, certifiedTopics) }),
        // Only used when nothing is scheduled this week: "your next sessions are …".
        prisma.classSession.findMany({
          where: { ...ownSessions, scheduledAt: { gt: now } },
          orderBy: { scheduledAt: "asc" },
          take: 3,
          select: SESSION_SELECT,
        }),
        prisma.classSession.findMany({
          where: { ...ownSessions, scheduledAt: { gt: now, lte: addDays(now, 7) } },
          orderBy: { scheduledAt: "asc" },
          select: SESSION_SELECT,
        }),
        getTutorAnalytics(tutorProfile.id, now),
      ])
    : [0, [], [], null];

  const enrolledLearnerCount = classes.reduce((sum, c) => sum + c._count.enrollments, 0);
  const runningClassCount = classes.filter((c) => c.status === "SCHEDULED").length;
  const isModerated = user?.status !== "ACTIVE";
  const days = groupByDay(weeklySessions);
  const laterDays = groupByDay(upcomingSessions);

  const steps = [
    { label: "Schedule your first class", done: classes.length > 0, href: "/tutor/classes/new" },
    { label: "Take a topic assessment", done: certifications.length > 0, href: "/tutor/assessments" },
  ];
  const onboardingComplete = steps.every((s) => s.done);
  const summary = analytics?.summary;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Tutor Portal"
        title="Dashboard"
        subtitle={`Your week ahead and how your classes are going. Times are in ${SCHOOL_TIME_ZONE_LABEL}.`}
        actions={
          <>
            <details className="dropdown dropdown-end">
              <summary className="btn btn-outline min-h-11">Download summary</summary>
              <div className="dropdown-content z-10 mt-2 w-80 max-w-[calc(100vw-2rem)] kt-card p-4 shadow-lg">
                <p className="mb-3 text-sm text-(--kt-muted)">
                  Your classes, sessions, learner gains and quiz record for a date range. Learners appear by anonymous ID only.
                </p>
                <ReportDownloadButtons endpoint="/api/tutor/report" params={{ scope: "summary" }} label="Download tutoring summary" />
              </div>
            </details>
            <Link href="/tutor/requests" className="btn btn-outline min-h-11">
              Review requests ({openRequestCount})
            </Link>
            <Link href="/tutor/classes/new" className="btn btn-primary min-h-11">Create a class</Link>
          </>
        }
      />

      {isModerated && (
        <div role="alert" className="rounded-(--kt-radius-box) border border-error/30 bg-error/10 px-5 py-4 space-y-1">
          <p className="flex items-center gap-2 text-error font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Your account is {user?.status === "BANNED" ? "banned" : "suspended"}
          </p>
          {user?.statusReason && (
            <p className="text-sm">
              <span className="font-semibold">Reason:</span> {user.statusReason}
            </p>
          )}
          <p className="text-sm text-(--kt-muted)">
            {user?.statusExpiresAt
              ? `In effect until ${formatDateTime(user.statusExpiresAt)}.`
              : "In effect indefinitely. Contact an administrator for details."}
          </p>
        </div>
      )}

      {!onboardingComplete && (
        <section aria-labelledby="getting-started" className="kt-card flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-8">
          <h2 id="getting-started" className="font-serif text-xl font-medium">Getting started</h2>
          <ol className="flex flex-col gap-2 sm:flex-row sm:gap-6">
            {steps.map((step) => (
              <li key={step.label} className="flex items-center gap-2">
                {step.done ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-success shrink-0" aria-hidden="true" />
                    <span className="text-(--kt-muted) line-through">{step.label}</span>
                    <span className="sr-only">(done)</span>
                  </>
                ) : (
                  <>
                    <Circle className="h-5 w-5 text-(--kt-muted) shrink-0" aria-hidden="true" />
                    <Link href={step.href} className="link text-primary">
                      {step.label}
                    </Link>
                  </>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-label="Your numbers" className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Average learner gain"
          value={summary?.avgGain == null ? "—" : `${signed(summary.avgGain)} pts`}
          hint={
            summary && summary.paired >= MIN_SAMPLE
              ? `${plural(summary.paired, "learner", "learners")} took both tests`
              : `Shown once ${MIN_SAMPLE} learners take both tests`
          }
          tone={summary?.avgGain == null ? "default" : summary.avgGain < 0 ? "error" : "success"}
        />
        <StatCard
          label="Hours taught this month"
          value={summary?.hoursThisMonth ?? 0}
          hint={`${plural(summary?.sessionsThisMonth ?? 0, "session", "sessions")} completed`}
        />
        <StatCard
          label="Learners enrolled"
          value={enrolledLearnerCount}
          hint={`${plural(runningClassCount, "running class", "running classes")}`}
          href="/tutor/students"
        />
        <StatCard
          label="Open class requests"
          value={openRequestCount}
          hint={`${plural(certifiedTopics.length, "certified topic", "certified topics")}${pendingCount > 0 ? `, ${pendingCount} pending` : ""}`}
          href="/tutor/requests"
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
              <Link href="/tutor/classes" className="link link-hover text-primary text-sm">
                My classes
              </Link>
            </div>

            {days.length > 0 ? (
              <WeekDayRail days={days} now={now} hrefFor={tutorClassHref} />
            ) : laterDays.length > 0 ? (
              <>
                <p className="px-5 pt-5 text-(--kt-muted)">Nothing scheduled in the next 7 days. Your next sessions:</p>
                <WeekDayRail days={laterDays} now={now} hrefFor={tutorClassHref} />
              </>
            ) : (
              <p className="px-5 py-6">
                No sessions scheduled.{" "}
                <Link href="/tutor/classes/new" className="link text-primary">
                  Create a class
                </Link>{" "}
                to start teaching.
              </p>
            )}
          </section>
          {analytics && (
            <DumbbellChart
              title="Learner gain by topic"
              subtitle={`Average over learners who took both tests; shown once ${MIN_SAMPLE} have.`}
              rows={analytics.topicEffectiveness.map((t) => ({
                key: `${t.subject}::${t.topic}`,
                label: t.topic,
                sublabel: `${subjectDisplayLabel(t.subject)} · ${plural(t.paired, "learner", "learners")}`,
                pre: t.avgPre,
                post: t.avgPost,
                gain: t.avgGain,
              }))}
              emptyHint="No session tests yet. Add a pre/post-test to a session to measure learner gain."
            />
          )}
        </div>
        {analytics && (
          <div className="flex min-w-0 flex-col gap-6">
            <QuestionsToReteach questions={analytics.hardestQuestions} />
            <ClassesCard outcomes={analytics.classOutcomes} fillRates={analytics.fillRates} />
          </div>
        )}
      </div>

      {analytics && (
        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <MiniBarChart
            title="Enrollments by month"
            subtitle={`Learners who joined your classes, last 6 months${
              analytics.enrollmentTrend.some((p) => p.withdrawals > 0)
                ? `; ${analytics.enrollmentTrend.reduce((sum, p) => sum + p.withdrawals, 0)} withdrew`
                : ""
            }`}
            bars={analytics.enrollmentTrend.map((p) => ({ key: p.key, label: p.label.slice(0, 3), value: p.enrollments }))}
            valueHeader="Joined"
            emptyHint="No enrollments in the last 6 months."
          />
          <MiniBarChart
            title="Hours taught per week"
            subtitle="Completed sessions, last 8 weeks (Monday to Sunday)"
            bars={analytics.workload.map((w) => ({ key: w.key, label: w.label, value: w.hours }))}
            valueHeader="Hours"
            emptyHint="No completed sessions in the last 8 weeks."
          />
        </div>
      )}
    </div>
  );
}
