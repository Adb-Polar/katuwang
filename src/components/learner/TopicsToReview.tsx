import Link from "next/link";
import { subjectDisplayLabel } from "@/lib/displayLabels";
import { WEAK_SCORE_THRESHOLD } from "@/lib/analytics/constants";
import type { WeakTopic } from "@/lib/analytics/learner";

const SHOWN = 5;

export function classSearchHref(subject: string, topic: string) {
  return `/learner/classes?${new URLSearchParams({ subject, topic })}`;
}

/** Dashboard side card: the learner's weakest topics, each with a link to classes on it. */
export default function TopicsToReview({ topics, hasTests }: { topics: WeakTopic[]; hasTests: boolean }) {
  const more = topics.length - SHOWN;
  return (
    <section aria-labelledby="topics-to-review" className="kt-card">
      <div className="px-5 py-4 border-b border-(--kt-border)">
        <h2 id="topics-to-review" className="font-serif text-xl font-medium">Topics to review</h2>
        <p className="text-sm text-(--kt-muted)">Your latest score is under {WEAK_SCORE_THRESHOLD}%.</p>
      </div>
      {!hasTests ? (
        <p className="px-5 py-6 text-sm text-(--kt-muted)">
          Take a session&apos;s pre-test and post-test to see which topics need more work.
        </p>
      ) : topics.length === 0 ? (
        <p className="px-5 py-6 text-sm">Your latest score is {WEAK_SCORE_THRESHOLD}% or higher on every topic.</p>
      ) : (
        <ul className="divide-y divide-(--kt-border)">
          {topics.slice(0, SHOWN).map((t) => (
            <li key={`${t.subject}::${t.topic}`} className="flex items-center gap-3 px-5 py-2.5">
              <span className="w-12 shrink-0 font-serif text-xl tabular-nums text-error">{t.latestScore}%</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold" title={t.topic}>{t.topic}</p>
                <p className="text-xs text-(--kt-muted)">
                  {subjectDisplayLabel(t.subject)} · {t.latestKind === "POST" ? "post-test" : "pre-test"}
                </p>
              </div>
              <Link href={classSearchHref(t.subject, t.topic)} className="btn btn-ghost btn-sm min-h-11 shrink-0 text-primary">
                Find a class
              </Link>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && (
        <p className="px-5 py-3 border-t border-(--kt-border) text-sm">
          <Link href="/learner/progress" className="link link-hover text-primary">
            {more} more in My progress
          </Link>
        </p>
      )}
    </section>
  );
}
