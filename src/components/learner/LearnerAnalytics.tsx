"use client";

import Link from "next/link";
import { GroupedBarChart, useThemeColors, type ChartRow, type DataColumn } from "@/components/charts";
import GainBadge from "@/components/charts/GainBadge";
import { subjectDisplayLabel } from "@/lib/displayLabels";
import type { LearnerAnalytics as Analytics } from "@/lib/analytics/learner";
import { WEAK_SCORE_THRESHOLD } from "@/lib/analytics/constants";

const TOPIC_BAR_WIDTH = 72;
const pct = (v: unknown) => (v == null ? "—" : `${v}%`);

const scoreColumns = (label: string): DataColumn<ChartRow>[] => [
  { header: label, cell: (r) => String(r.label) },
  { header: "Pre-test", align: "right", cell: (r) => pct(r.avgPre) },
  { header: "Post-test", align: "right", cell: (r) => pct(r.avgPost) },
  { header: "Gain", align: "right", cell: (r) => <GainBadge value={(r.avgGain as number | null) ?? null} unit=" pts" /> },
  { header: "Tests", align: "right", cell: (r) => String(r.tests) },
];

export function classSearchHref(subject: string, topic: string) {
  return `/learner/classes?${new URLSearchParams({ subject, topic })}`;
}

/**
 * Learner dashboard analytics: scores by subject and topic, topics to review, and
 * monthly activity. Every number is the learner's own; no class or cohort averages.
 */
export default function LearnerAnalytics({ data }: { data: Analytics }) {
  const c = useThemeColors();
  const scoreSeries = [
    { key: "avgPre", name: "Pre-test", color: c.secondary },
    { key: "avgPost", name: "Post-test", color: c.primary },
  ];
  const noTests = data.bySubject.length === 0;
  const noTestsHint = "No test results yet. Take a session's pre-test and post-test to see your scores here.";

  const subjects: ChartRow[] = data.bySubject.map((r) => ({ ...r, label: subjectDisplayLabel(r.subject) }));
  const topics: ChartRow[] = data.byTopic.map((r) => ({ ...r, label: `${r.topic} (${subjectDisplayLabel(r.subject)})`, tick: r.topic }));
  const hasActivity = data.activity.some((p) => p.sessions > 0 || p.classesJoined > 0);

  return (
    <section aria-labelledby="learner-analytics" className="flex flex-col gap-6">
      <div>
        <h2 id="learner-analytics" className="font-serif text-2xl font-medium">Analytics</h2>
        <p className="text-sm text-(--kt-muted)">Built from your own pre-test and post-test scores. Only you see these numbers.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        <GroupedBarChart
          title="Average score by subject"
          data={subjects}
          xKey="label"
          series={scoreSeries}
          unit="%"
          yDomain={[0, 100]}
          tableColumns={scoreColumns("Subject")}
          emptyHint={noTestsHint}
        />

        <div className="card kt-card">
          <div className="card-body gap-3 p-5">
            <h3 className="font-serif text-lg font-medium">Topics to review</h3>
            <p className="text-sm text-(--kt-muted)">Your latest score is under {WEAK_SCORE_THRESHOLD}% on these topics.</p>
            {noTests ? (
              <p className="py-4 text-sm text-(--kt-muted)">{noTestsHint}</p>
            ) : data.weakTopics.length === 0 ? (
              <p className="py-4 text-sm">Your latest score is {WEAK_SCORE_THRESHOLD}% or higher on every topic.</p>
            ) : (
              <ul className="divide-y divide-(--kt-border)">
                {data.weakTopics.map((t) => (
                  <li key={`${t.subject}::${t.topic}`} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{t.topic}</p>
                      <p className="text-xs text-(--kt-muted)">
                        {subjectDisplayLabel(t.subject)} · {t.latestKind === "POST" ? "post-test" : "pre-test"} {t.latestScore}%
                      </p>
                    </div>
                    <Link href={classSearchHref(t.subject, t.topic)} className="btn btn-sm btn-ghost text-primary shrink-0">
                      Find a class
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <GroupedBarChart
        title="Average score by topic"
        data={topics}
        xKey="label"
        tickKey="tick"
        minChartWidth={topics.length > 8 ? topics.length * TOPIC_BAR_WIDTH : undefined}
        series={scoreSeries}
        unit="%"
        yDomain={[0, 100]}
        tableColumns={scoreColumns("Topic")}
        emptyHint={noTestsHint}
      />

      <GroupedBarChart
        title="Your activity by month"
        data={hasActivity ? data.activity : []}
        xKey="label"
        series={[
          { key: "sessions", name: "Sessions held", color: c.primary },
          { key: "classesJoined", name: "Classes joined", color: c.accent },
        ]}
        emptyHint="No sessions or new classes in the last 6 months."
        footer={
          <p className="text-xs text-(--kt-muted)">
            Sessions held counts completed sessions of classes you were enrolled in at the time. Attendance is not recorded.
          </p>
        }
      />
    </section>
  );
}
