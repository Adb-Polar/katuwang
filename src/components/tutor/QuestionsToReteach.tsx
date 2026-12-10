import { subjectDisplayLabel } from "@/lib/displayLabels";
import { MIN_SAMPLE } from "@/lib/analytics/constants";
import type { HardQuestion } from "@/lib/analytics/tutor";

/** Dashboard side card: the questions learners miss most on the post-test, across the tutor's classes. */
export default function QuestionsToReteach({ questions }: { questions: HardQuestion[] }) {
  return (
    <section aria-labelledby="worth-reteaching" className="kt-card">
      <div className="px-5 py-4 border-b border-(--kt-border)">
        <h2 id="worth-reteaching" className="font-serif text-xl font-medium">Worth re-teaching</h2>
        <p className="text-sm text-(--kt-muted)">Questions learners miss most on the post-test.</p>
      </div>
      {questions.length === 0 ? (
        <p className="px-5 py-6 text-sm text-(--kt-muted)">
          Shown once a question has at least {MIN_SAMPLE} post-test answers.
        </p>
      ) : (
        <ol className="divide-y divide-(--kt-border)">
          {questions.map((q) => (
            <li key={q.questionId} className="flex flex-col gap-1.5 px-5 py-3">
              <p className="text-sm line-clamp-2" title={q.prompt}>{q.prompt}</p>
              <div className="flex items-center gap-3">
                <progress className="progress progress-error flex-1" value={q.postRate} max={100} aria-label="Post-test answers correct" />
                <span className="shrink-0 text-sm font-semibold tabular-nums">{q.postRate}% correct</span>
              </div>
              <p className="text-xs text-(--kt-muted)">
                {q.topic} · {subjectDisplayLabel(q.subject)} · {q.postAnswered} answers
                {q.preRate != null && ` · pre-test ${q.preRate}%`}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
