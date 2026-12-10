"use client";

import { useState } from "react";
import GainBadge from "./GainBadge";

export interface DumbbellRow {
  key: string;
  label: string;
  /** Second line under the label, e.g. the subject or the learner count. */
  sublabel?: string;
  /** Used by the optional filter buttons. */
  group?: string;
  pre: number | null;
  post: number | null;
  gain: number | null;
}

/** Phone: the label sits on its own line above the track. Wider: label | track | gain in one row. */
const ROW_GRID = "grid grid-cols-[minmax(0,1fr)_4.5rem] gap-x-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_4.5rem]";

const clamp = (v: number) => Math.min(100, Math.max(0, v));

/**
 * Pre-test → post-test per row on one 0–100% axis: a hollow dot for the pre-test, a filled dot
 * for the post-test and a line between them, with the gain beside it. Reads the change directly,
 * where grouped bars make you compare two bar heights. A row with a missing score shows
 * `missingLabel` instead of a dot. Optional `groups` add filter buttons (e.g. by subject).
 */
export default function DumbbellChart({
  title,
  subtitle,
  rows,
  groups = [],
  groupLabel = "Filter",
  emptyHint = "No data yet.",
  missingLabel = "Not enough data yet",
  rowHeader = "Topic",
}: {
  title: string;
  subtitle?: string;
  rows: DumbbellRow[];
  groups?: { value: string; label: string }[];
  groupLabel?: string;
  emptyHint?: string;
  missingLabel?: string;
  /** Header of the data table's first column. */
  rowHeader?: string;
}) {
  const [group, setGroup] = useState("");
  const shown = group ? rows.filter((r) => r.group === group) : rows;
  const filters = [{ value: "", label: "All" }, ...groups];

  return (
    <section className="kt-card flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-medium">{title}</h2>
          {subtitle && <p className="text-sm text-(--kt-muted)">{subtitle}</p>}
        </div>
        {groups.length > 1 && (
          <div role="group" aria-label={groupLabel} className="kt-tabs flex-wrap">
            {filters.map((f) => (
              <button
                key={f.value}
                type="button"
                className="kt-tab"
                data-active={group === f.value}
                aria-pressed={group === f.value}
                onClick={() => setGroup(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="py-6 text-sm text-(--kt-muted)">{emptyHint}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-4 text-sm text-(--kt-muted)" aria-hidden="true">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-base-content/50 bg-base-100" />
              Pre-test
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Post-test
            </span>
          </div>
          <ul className="flex flex-col">
            {shown.map((r) => {
              const hasBoth = r.pre != null && r.post != null;
              const lo = hasBoth ? clamp(Math.min(r.pre!, r.post!)) : 0;
              const hi = hasBoth ? clamp(Math.max(r.pre!, r.post!)) : 0;
              return (
                <li
                  key={r.key}
                  className={`${ROW_GRID} items-center gap-y-1 border-b border-(--kt-border) py-2 last:border-b-0`}
                >
                  <div className="col-span-2 min-w-0 sm:col-span-1">
                    <p className="truncate text-sm font-semibold" title={r.label}>{r.label}</p>
                    {r.sublabel && <p className="truncate text-xs text-(--kt-muted)">{r.sublabel}</p>}
                  </div>
                  {hasBoth ? (
                    <div className="relative h-5" role="img" aria-label={`${r.label}: pre-test ${r.pre}%, post-test ${r.post}%`}>
                      <span className="absolute inset-x-0 top-[9px] h-0.5 rounded bg-base-200" />
                      <span className="absolute top-2 h-1 rounded bg-primary/40" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
                      <span
                        className="absolute top-[3px] -ml-[7px] h-3.5 w-3.5 rounded-full border-2 border-base-content/50 bg-base-100"
                        style={{ left: `${clamp(r.pre!)}%` }}
                      />
                      <span className="absolute top-[3px] -ml-[7px] h-3.5 w-3.5 rounded-full bg-primary" style={{ left: `${clamp(r.post!)}%` }} />
                    </div>
                  ) : (
                    <p className="text-sm text-(--kt-muted)">{missingLabel}</p>
                  )}
                  <p className="text-right text-sm">
                    <GainBadge value={r.gain} unit=" pts" />
                  </p>
                </li>
              );
            })}
          </ul>
          <div
            className={`${ROW_GRID} text-xs text-(--kt-muted)`}
            aria-hidden="true"
          >
            <span className="hidden sm:block" />
            <span className="flex justify-between">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </span>
            <span />
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer text-primary">Show data table</summary>
            <div className="overflow-x-auto">
              <table className="table table-sm mt-2">
                <thead>
                  <tr>
                    <th scope="col">{rowHeader}</th>
                    <th scope="col" className="text-right">Pre-test</th>
                    <th scope="col" className="text-right">Post-test</th>
                    <th scope="col" className="text-right">Gain</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.key}>
                      <th scope="row" className="font-normal">
                        {r.label}
                        {r.sublabel && <span className="text-(--kt-muted)"> · {r.sublabel}</span>}
                      </th>
                      <td className="text-right">{r.pre == null ? "—" : `${r.pre}%`}</td>
                      <td className="text-right">{r.post == null ? "—" : `${r.post}%`}</td>
                      <td className="text-right">{r.gain == null ? "—" : `${r.gain > 0 ? "+" : ""}${r.gain}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
