import Link from "next/link";

const TONE_CLASS = { default: "", success: "text-success", error: "text-error" } as const;

/**
 * One headline number in a card. With `href` the whole card links to the list behind the number.
 * `tone` colours the number (a gain, or something that needs attention); the label says what it means.
 */
export default function StatCard({ label, value, hint, href, tone = "default" }: {
  label: string;
  value: number | string;
  hint?: string;
  href?: string;
  tone?: keyof typeof TONE_CLASS;
}) {
  const body = (
    <>
      <span className="text-sm text-(--kt-muted)">{label}</span>
      <span className={`font-serif text-3xl font-medium tabular-nums leading-tight ${TONE_CLASS[tone]}`}>{value}</span>
      {hint && <span className="text-sm text-(--kt-muted)">{hint}</span>}
    </>
  );
  const className = "kt-card flex! flex-col gap-1 px-5 py-4";
  return href ? (
    <Link href={href} className={`${className} hover:border-primary transition-colors`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
