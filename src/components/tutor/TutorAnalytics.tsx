"use client";

import { BarChartCard, GroupedBarChart, useThemeColors, type ChartRow, type DataColumn } from "@/components/charts";
import GainBadge from "@/components/charts/GainBadge";
import { statusDisplayLabel, subjectDisplayLabel } from "@/lib/displayLabels";
import { MIN_SAMPLE } from "@/lib/analytics/constants";
import type { TutorAnalytics as Analytics } from "@/lib/analytics/tutor";

const TOPIC_BAR_WIDTH = 72;
const pct = (v: unknown) => (v == null ? "—" : `${v}%`);

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="card kt-card">
      <div className="card-body gap-3 p-5">
        <h3 className="font-serif text-lg font-medium">{title}</h3>
        {subtitle && <p className="text-sm text-(--kt-muted)">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-4 text-sm text-(--kt-muted)">{children}</p>;

/**
 * Tutor dashboard analytics over the tutor's own classes: gain by topic, the questions
 * learners miss most, enrollment trend, class outcomes, seats filled and weekly workload.
 * Learners never appear by identity, only as counts and averages.
 */
export default function TutorAnalytics({ data }: { data: Analytics }) {
  const c = useThemeColors();

  const topics: ChartRow[] = data.topicEffectiveness.map((t) => ({
    ...t,
    label: `${t.topic} (${subjectDisplayLabel(t.subject)})`,
    tick: t.topic,
  }));
  const topicColumns: DataColumn<ChartRow>[] = [
    { header: "Topic", cell: (r) => String(r.label) },
    { header: "Pre-test", align: "right", cell: (r) => pct(r.avgPre) },
    { header: "Post-test", align: "right", cell: (r) => pct(r.avgPost) },
    {
      header: "Gain",
      align: "right",
      cell: (r) =>
        (r.paired as number) < MIN_SAMPLE ? (
          <span className="text-xs text-(--kt-muted)">Not enough data</span>
        ) : (
          <GainBadge value={(r.avgGain as number | null) ?? null} unit=" pts" />
        ),
    },
    { header: "Learners with both tests", align: "right", cell: (r) => String(r.paired) },
    { header: "Sessions", align: "right", cell: (r) => String(r.sessions) },
  ];

  const hasEnrollments = data.enrollmentTrend.some((p) => p.enrollments > 0 || p.withdrawals > 0);
  const hasWorkload = data.workload.some((w) => w.sessions > 0);
  const workloadColumns: DataColumn<ChartRow>[] = [
    { header: "Week of", cell: (r) => String(r.label) },
    { header: "Sessions", align: "right", cell: (r) => String(r.sessions) },
    { header: "Hours", align: "right", cell: (r) => String(r.hours) },
  ];

  return (
    <section aria-labelledby="tutor-analytics" className="flex flex-col gap-6">
      <div>
        <h2 id="tutor-analytics" className="font-serif text-2xl font-medium">Analytics</h2>
        <p className="text-sm text-(--kt-muted)">
          Across all your classes. Averages appear once at least {MIN_SAMPLE} learners have taken both the pre-test and the post-test.
        </p>
      </div>

      <GroupedBarChart
        title="Learner gain by topic"
        data={topics}
        xKey="label"
        tickKey="tick"
        minChartWidth={topics.length > 8 ? topics.length * TOPIC_BAR_WIDTH : undefined}
        series={[
          { key: "avgPre", name: "Pre-test", color: c.secondary },
          { key: "avgPost", name: "Post-test", color: c.primary },
        ]}
        unit="%"
        yDomain={[0, 100]}
        tableColumns={topicColumns}
        emptyHint="No session tests yet. Add a pre/post-test to a session to measure learner gain."
      />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Card title="Questions learners miss most" subtitle="Lowest share of correct post-test answers, across all your session tests.">
          {data.hardestQuestions.length === 0 ? (
            <Empty>Shown once a question has at least {MIN_SAMPLE} post-test answers.</Empty>
          ) : (
            <ol className="flex flex-col gap-4">
              {data.hardestQuestions.map((q) => (
                <li key={q.questionId} className="flex flex-col gap-1">
                  <p className="text-sm line-clamp-2" title={q.prompt}>{q.prompt}</p>
                  <p className="text-xs text-(--kt-muted)">
                    {q.topic} · {subjectDisplayLabel(q.subject)} · {q.postAnswered} post-test answers
                  </p>
                  <div className="flex items-center gap-3">
                    <progress className="progress progress-error flex-1" value={q.postRate} max={100} aria-label="Post-test correct" />
                    <span className="w-28 shrink-0 text-right text-xs tabular-nums">
                      {q.postRate}% correct{q.preRate != null && <span className="text-(--kt-muted)"> (pre {q.preRate}%)</span>}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <GroupedBarChart
          title="Enrollments by month"
          data={hasEnrollments ? data.enrollmentTrend : []}
          xKey="label"
          series={[
            { key: "enrollments", name: "Joined", color: c.primary },
            { key: "withdrawals", name: "Withdrew", color: c.error },
          ]}
          emptyHint="No enrollments in the last 6 months."
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {data.classOutcomes.length === 0 ? (
          <Card title="Classes by status">
            <Empty>You have not created a class yet.</Empty>
          </Card>
        ) : (
          <BarChartCard
            title="Classes by status"
            rows={data.classOutcomes}
            labelKey="status"
            color={c.accent}
            labelFormatter={statusDisplayLabel}
          />
        )}

        <Card title="Seats filled" subtitle="Classes that are still running, fullest first.">
          {data.fillRates.length === 0 ? (
            <Empty>No running classes.</Empty>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.fillRates.map((f) => (
                <li key={f.code} className="flex flex-col gap-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate">
                      <span className="kt-id">{f.code}</span> · {subjectDisplayLabel(f.subject)}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {f.enrolled}/{f.capacity}
                    </span>
                  </div>
                  <progress className="progress progress-primary" value={f.rate} max={100} aria-label={`${f.code} seats filled`} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <GroupedBarChart
        title="Hours taught per week"
        data={hasWorkload ? data.workload : []}
        xKey="label"
        series={[{ key: "hours", name: "Hours", color: c.primary }]}
        tableColumns={workloadColumns}
        emptyHint="No completed sessions in the last 8 weeks."
        footer={<p className="text-xs text-(--kt-muted)">Completed sessions only, by the week they were held (Monday to Sunday).</p>}
      />
    </section>
  );
}
