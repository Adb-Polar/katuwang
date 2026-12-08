/** Signed pre→post gain as the `.kt-delta` ▲/▼ badge; a dash when there is no paired score. */
export default function GainBadge({ value, unit = "" }: { value: number | null; unit?: string }) {
  if (value == null) return <span className="text-(--kt-muted)">—</span>;
  return (
    <span className="kt-delta" data-dir={value < 0 ? "down" : "up"}>
      {value > 0 ? "+" : ""}
      {value}
      {unit}
    </span>
  );
}
