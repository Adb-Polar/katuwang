import type { ReactNode } from "react";

export interface MiniBar {
  key: string;
  label: string;
  value: number;
}

const BAR_AREA_PX = 96;

/**
 * A small single-series column chart for dashboard side cards (a few months or weeks).
 * Plain CSS, so it renders on the server; the value sits on each bar and a data table
 * follows, so the numbers never depend on reading bar heights.
 */
export default function MiniBarChart({
  title,
  subtitle,
  bars,
  valueHeader = "Count",
  emptyHint = "Nothing yet.",
  footer,
}: {
  title: string;
  subtitle?: string;
  bars: MiniBar[];
  valueHeader?: string;
  emptyHint?: string;
  footer?: ReactNode;
}) {
  const max = Math.max(0, ...bars.map((b) => b.value));

  return (
    <section className="kt-card flex flex-col gap-3 p-5">
      <div>
        <h2 className="font-serif text-xl font-medium">{title}</h2>
        {subtitle && <p className="text-sm text-(--kt-muted)">{subtitle}</p>}
      </div>
      {max === 0 ? (
        <p className="py-6 text-sm text-(--kt-muted)">{emptyHint}</p>
      ) : (
        <>
          <div className="flex items-end gap-2 border-b border-(--kt-border)" style={{ height: BAR_AREA_PX + 24 }} aria-hidden="true">
            {bars.map((b) => (
              <div key={b.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs font-semibold tabular-nums">{b.value}</span>
                <span
                  className="w-full max-w-7 rounded-t-sm bg-primary"
                  style={{ height: Math.round((b.value / max) * BAR_AREA_PX) }}
                />
              </div>
            ))}
          </div>
          <div className="flex gap-2" aria-hidden="true">
            {bars.map((b) => (
              <span key={b.key} className="flex-1 text-center text-xs leading-tight text-(--kt-muted)">
                {b.label}
              </span>
            ))}
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer text-primary">Show data table</summary>
            <table className="table table-sm mt-2">
              <thead>
                <tr>
                  <th scope="col" />
                  <th scope="col" className="text-right">{valueHeader}</th>
                </tr>
              </thead>
              <tbody>
                {bars.map((b) => (
                  <tr key={b.key}>
                    <th scope="row" className="font-normal">{b.label}</th>
                    <td className="text-right tabular-nums">{b.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
      {footer}
    </section>
  );
}
