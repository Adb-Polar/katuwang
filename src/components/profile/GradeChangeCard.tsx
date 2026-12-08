"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FeedbackBanner from "@/components/ui/FeedbackBanner";
import FormField from "@/components/ui/FormField";
import { GRADE_LEVELS, gradeLabel } from "@/lib/gradeLevels";
import { formatDate } from "@/lib/datetime";

interface GradeChangeRequest {
  id: string;
  fromGrade: string;
  toGrade: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

interface GradeChangeState {
  gradeLevel: string | null;
  pending: GradeChangeRequest | null;
  lastDecision: GradeChangeRequest | null;
}

/**
 * Shows the student's grade level and lets them ask an admin to change it.
 * The grade only changes once an admin approves the request.
 */
export default function GradeChangeCard({ currentGrade }: { currentGrade: string }) {
  const router = useRouter();
  const [state, setState] = useState<GradeChangeState | null>(null);
  const [toGrade, setToGrade] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/user/grade-change");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load your grade change.");
        if (!cancelled) setState(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load your grade change.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [version]);

  const grade = state?.gradeLevel ?? currentGrade;

  const send = async (method: "POST" | "DELETE", body?: unknown) => {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/user/grade-change", {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setSuccess(method === "POST" ? "Request sent. An administrator will review it." : "Request cancelled.");
      setToGrade("");
      setReason("");
      setVersion((v) => v + 1);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const lastDecision = state?.lastDecision;

  return (
    <div className="space-y-4">
      <FeedbackBanner variant="error" message={error || null} />
      <FeedbackBanner variant="success" message={success || null} />

      <p>
        Your grade level: <span className="font-medium">{grade ? gradeLabel(grade) : "Not set"}</span>
      </p>

      {!state && !error ? (
        <p role="status" className="text-sm text-(--kt-muted)">Loading…</p>
      ) : state?.pending ? (
        <div className="space-y-3">
          <p>
            Waiting for review: {gradeLabel(state.pending.fromGrade)} → <span className="font-medium">{gradeLabel(state.pending.toGrade)}</span>
            <span className="text-sm text-(--kt-muted)"> · asked {formatDate(state.pending.createdAt)}</span>
          </p>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => send("DELETE")}>
            Cancel request
          </button>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            send("POST", { toGrade, reason: reason.trim() });
          }}
        >
          {lastDecision?.status === "REJECTED" && (
            <p className="text-sm text-(--kt-muted)">
              Your last request ({gradeLabel(lastDecision.toGrade)}) was not approved
              {lastDecision.reviewNote ? `: ${lastDecision.reviewNote}` : "."}
            </p>
          )}
          <FormField size="md" label="New grade level" required>
            <select value={toGrade} onChange={(e) => setToGrade(e.target.value)} className="select select-bordered w-full" required>
              <option value="" disabled>
                Select grade
              </option>
              {GRADE_LEVELS.filter((g) => g.value !== grade).map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField size="md" label="Reason" hint="Optional, e.g. “moved up to Grade 9 this school year”.">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="textarea textarea-bordered w-full"
              maxLength={500}
              rows={2}
            />
          </FormField>
          <button type="submit" className="btn btn-primary" disabled={busy || !toGrade}>
            {busy ? <span className="loading loading-spinner loading-sm"></span> : "Ask for a grade change"}
          </button>
        </form>
      )}
    </div>
  );
}
