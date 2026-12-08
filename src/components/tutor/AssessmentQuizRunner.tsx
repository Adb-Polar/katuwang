"use client";

import { useState } from "react";
import Link from "next/link";
import FeedbackBanner from "@/components/ui/FeedbackBanner";
import BackLink from "@/components/ui/BackLink";
import PageHeader from "@/components/ui/PageHeader";
import { QuizLayout, QuizQuestionList, QuizResult, QuizSubmitBar, type QuizListItem } from "@/components/quiz/QuizQuestionList";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import QuizCountdown from "@/components/quiz/QuizCountdown";
import { subjectDisplayLabel } from "@/lib/displayLabels";

export type QuizItem = QuizListItem;
export interface QuizAttempt {
  id: string;
  subject: string;
  topic: string;
  attemptNo: number;
  status: "IN_PROGRESS" | "PASSED" | "FAILED";
  certificationEligible?: boolean;
  questionCount: number;
  passPercent: number;
  correctCount?: number;
  scorePercent?: number;
  deadlineAt?: string | null;
  submittedLate?: boolean;
  submittedAt: string | null;
  items: QuizItem[];
}

export default function AssessmentQuizRunner({ attempt: initial }: { attempt: QuizAttempt }) {
  const [attempt, setAttempt] = useState<QuizAttempt>(initial);
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      initial.items.filter((i) => i.selectedOptionId).map((i) => [i.questionId, i.selectedOptionId!])
    )
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const submitted = attempt.status !== "IN_PROGRESS";
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === attempt.items.length;

  // Each answer is saved as it is picked: if the time runs out before the submit
  // gets through, the saved answers are what gets graded.
  const saveAnswer = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    fetch(`/api/tutor/assessments/${attempt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId, optionId }),
    })
      .then(async (res) => {
        if (!res.ok) setError((await res.json().catch(() => null))?.error || "Your answer could not be saved.");
      })
      .catch(() => setError("Your answer could not be saved. Check your connection."));
  };

  const doSubmit = async () => {
    // The countdown and the button can both fire; only one submit goes out.
    if (submitting) return;
    setConfirmOpen(false);
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/tutor/assessments/${attempt.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: Object.entries(answers).map(([questionId, optionId]) => ({ questionId, optionId })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit.");
      setAttempt(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit.");
    } finally {
      setSubmitting(false);
    }
  };

  const passed = attempt.status === "PASSED";
  const practiceOnly = attempt.certificationEligible === false;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <BackLink href="/tutor/assessments">Back to assessments</BackLink>
        <PageHeader
          eyebrow="Topic assessment"
          title={attempt.topic}
          subtitle={`${subjectDisplayLabel(attempt.subject)} · ${attempt.questionCount} questions · pass mark ${attempt.passPercent}% · attempt ${attempt.attemptNo}`}
        />
      </div>

      {submitted && (
        <QuizResult
          scorePercent={attempt.scorePercent}
          verdict={
            <span className={practiceOnly ? "" : passed ? "text-success" : "text-error"}>
              {practiceOnly ? "Practice result" : passed ? "Passed" : "Not passed"}
            </span>
          }
          correct={attempt.correctCount}
          total={attempt.questionCount}
        >
          <p>
            {practiceOnly
              ? "This attempt used demo or unreviewed questions, so it can't verify you. A reviewed assessment or an admin review is needed."
              : passed
              ? "Your result is recorded. Your topic status is on the Assessments page."
              : `You need ${attempt.passPercent}% to pass. You can retake it from the Assessments page.`}
          </p>
        </QuizResult>
      )}

      <FeedbackBanner variant="error" message={error || null} />
      {submitted && attempt.submittedLate && (
        <FeedbackBanner variant="warning" message="Time ran out before this attempt was submitted, so only the answers saved before the time limit were graded." />
      )}
      <QuizLayout
        timer={!submitted && attempt.deadlineAt && <QuizCountdown deadlineAt={attempt.deadlineAt} onExpire={doSubmit} />}
        action={submitted ? (
            <div className="flex justify-end">
              <Link href="/tutor/assessments" className="btn btn-outline">Back to assessments</Link>
            </div>
          ) : (
            <QuizSubmitBar
              answered={answeredCount}
              total={attempt.items.length}
              submitting={submitting}
              label="Submit assessment"
              onSubmit={() => (allAnswered ? doSubmit() : setConfirmOpen(true))}
            />
        )}
      >
        <QuizQuestionList
          items={attempt.items}
          answers={answers}
          onAnswer={saveAnswer}
          submitted={submitted}
          topic={attempt.topic}
        />
      </QuizLayout>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit with unanswered questions?"
        description={`${attempt.items.length - answeredCount} question(s) are unanswered and will be marked wrong.`}
        confirmLabel="Submit anyway"
        onConfirm={doSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
