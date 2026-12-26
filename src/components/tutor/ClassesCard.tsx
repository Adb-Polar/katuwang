import { statusDisplayLabel, subjectDisplayLabel } from "@/lib/displayLabels";
import type { FillRate } from "@/lib/analytics/tutor";

/** Segment colours differ in lightness as well as hue, and every segment is also labelled with its count. */
const STATUS_CLASS: Record<string, string> = {
  SCHEDULED: "bg-primary",
  COMPLETED: "bg-primary/45",
  CANCELLED: "bg-accent",
  SUSPENDED: "bg-warning",
  BANNED: "bg-error",
};
const RUNNING = "SCHEDULED";
const statusLabel = (status: string) => (status === RUNNING ? "Running" : statusDisplayLabel(status));

/** Dashboard side card: the tutor's classes by status as one stacked bar, then seats filled per running class. */
export default function ClassesCard({
  outcomes,
  fillRates,
}: {
  outcomes: { status: string; count: number }[];
  fillRates: FillRate[];
}) {
  const total = outcomes.reduce((sum, o) => sum + o.count, 0);
  return (
    <section aria-labelledby="your-classes" className="kt-card flex flex-col gap-4 p-5">
      <h2 id="your-classes" className="font-serif text-xl font-medium">Your classes</h2>
      {total === 0 ? (
        <p className="text-sm text-(--kt-muted)">You have not created a class yet.</p>
      ) : (
        <>
          <div>
            <div className="flex h-3 gap-0.5 overflow-hidden rounded" aria-hidden="true">
              {outcomes.map((o) => (
                <span key={o.status} className={STATUS_CLASS[o.status] ?? "bg-base-300"} style={{ flexGrow: o.count }} />
              ))}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {outcomes.map((o) => (
                <li key={o.status} className="inline-flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-sm ${STATUS_CLASS[o.status] ?? "bg-base-300"}`} aria-hidden="true" />
                  {statusLabel(o.status)} <span className="font-semibold tabular-nums">{o.count}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-(--kt-muted)">Seats filled</h3>
            {fillRates.length === 0 ? (
              <p className="text-sm text-(--kt-muted)">No running classes.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {fillRates.map((f) => (
                  <li key={f.code} className="flex flex-col gap-1">
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="truncate">
                        <span className="kt-id">{f.code}</span> · {subjectDisplayLabel(f.subject)}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {f.enrolled}/{f.capacity}
                      </span>
                    </div>
                    <progress className="progress progress-primary" value={f.rate} max={100} aria-label={`${f.code} seats filled`} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
