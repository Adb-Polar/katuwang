"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import FeedbackBanner from "@/components/ui/FeedbackBanner";
import LoadingRow from "@/components/ui/LoadingRow";
import Pagination from "@/components/ui/Pagination";
import PromptDialog from "@/components/ui/PromptDialog";
import Tabs from "@/components/ui/Tabs";
import AnonymousIdText from "@/components/ui/AnonymousIdText";
import NotificationFocusBanner from "@/components/ui/NotificationFocusBanner";
import { useToast } from "@/components/ui/Toast";
import { useNotificationFocus } from "@/hooks/useNotificationFocus";
import { formatDateTime } from "@/lib/datetime";
import { gradeLabel } from "@/lib/gradeLevels";
import { ADMIN_PAGE_SIZE } from "@/lib/pagination";

type Status = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

interface GradeChange {
  id: string;
  fromGrade: string;
  toGrade: string;
  reason: string | null;
  status: Status;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  user: {
    id: string;
    anonymousId: string;
    firstName: string;
    lastName: string;
    role: "STUDENT_LEARNER" | "STUDENT_TUTOR";
    gradeLevel: string | null;
    section: string | null;
  };
  reviewedBy: { anonymousId: string } | null;
}

interface Inbox {
  requests: GradeChange[];
  total: number;
  pendingCount: number;
}

const EMPTY_TEXT: Record<Status, string> = {
  PENDING: "No grade changes are waiting for review.",
  APPROVED: "No grade changes have been approved yet.",
  REJECTED: "No grade changes have been rejected.",
  CANCELLED: "No grade change requests were cancelled.",
};

/** Admin review queue for learner and tutor grade-level change requests. */
export default function GradeChangeInbox() {
  const toast = useToast();
  const { focusId, clearFocus } = useNotificationFocus();
  const [status, setStatus] = useState<Status>("PENDING");
  const [page, setPage] = useState(1);
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<GradeChange | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const query = new URLSearchParams({ status, page: String(page), ...(focusId ? { id: focusId } : {}) });
        const res = await fetch(`/api/admin/grade-changes?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load the grade changes.");
        if (!cancelled) {
          setInbox(data);
          setError("");
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load the grade changes.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, page, version, focusId]);

  const review = async (request: GradeChange, decision: "APPROVE" | "REJECT", note = "") => {
    setSavingId(request.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/grade-changes/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: note.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update the request.");
      toast(decision === "APPROVE" ? `Grade changed to ${gradeLabel(request.toGrade)}.` : "Request rejected.");
      setRejecting(null);
      if (inbox?.requests.length === 1 && page > 1) setPage(page - 1);
      else setVersion((v) => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the request.");
    } finally {
      setSavingId(null);
    }
  };

  const changeTab = (key: string) => {
    setStatus(key as Status);
    setPage(1);
    setInbox(null);
  };

  return (
    <div className="space-y-4">
      <Tabs
        tabs={[
          { key: "PENDING", label: "Pending", count: inbox?.pendingCount },
          { key: "APPROVED", label: "Approved" },
          { key: "REJECTED", label: "Rejected" },
          { key: "CANCELLED", label: "Cancelled" },
        ]}
        active={status}
        onChange={changeTab}
      />
      <FeedbackBanner variant="error" message={error || null} />
      {focusId && inbox && <NotificationFocusBanner found={inbox.requests.length > 0} onShowAll={clearFocus} />}

      {!inbox && !error ? (
        <LoadingRow />
      ) : inbox && inbox.requests.length === 0 ? (
        <section className="card kt-card">
          <p className="kt-card-body text-(--kt-muted)">{EMPTY_TEXT[status]}</p>
        </section>
      ) : inbox ? (
        <section className="card kt-card" aria-label="Grade change requests">
          <ul>
            {inbox.requests.map((r) => (
              <li key={r.id} className="px-5 py-5 border-b border-(--kt-border) last:border-b-0 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0">
                    <p className="text-sm text-(--kt-muted)">
                      {r.user.role === "STUDENT_TUTOR" ? "Tutor" : "Learner"} · asked {formatDateTime(r.createdAt)}
                    </p>
                    <h2 className="font-serif text-xl font-medium leading-snug break-words">
                      <Link href={`/admin/users/${r.user.id}`} className="hover:underline">
                        {r.user.firstName} {r.user.lastName}
                      </Link>{" "}
                      <AnonymousIdText id={r.user.anonymousId} role={r.user.role === "STUDENT_TUTOR" ? "TUTOR" : "LEARNER"} />
                    </h2>
                    <p>
                      {gradeLabel(r.fromGrade)} → <span className="font-medium">{gradeLabel(r.toGrade)}</span>
                      {r.user.section && <span className="text-(--kt-muted)"> · section {r.user.section}</span>}
                    </p>
                  </div>
                  {r.status === "PENDING" && (
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button type="button" className="btn btn-primary" disabled={savingId === r.id} onClick={() => review(r, "APPROVE")}>
                        {savingId === r.id ? "Saving…" : "Approve"}
                      </button>
                      <button type="button" className="btn btn-outline btn-error" disabled={savingId === r.id} onClick={() => setRejecting(r)}>
                        Reject
                      </button>
                    </div>
                  )}
                </div>
                {r.reason && <p className="max-w-prose break-words whitespace-pre-wrap">Reason: {r.reason}</p>}
                {r.reviewedAt && (
                  <p className="text-sm text-(--kt-muted)">
                    {r.status === "APPROVED" ? "Approved" : "Rejected"} {formatDateTime(r.reviewedAt)}
                    {r.reviewedBy && (
                      <>
                        {" "}
                        by <AnonymousIdText id={r.reviewedBy.anonymousId} role="ADMIN" />
                      </>
                    )}
                    {r.reviewNote && <> · Note: {r.reviewNote}</>}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {inbox && <Pagination page={page} pageSize={ADMIN_PAGE_SIZE} total={inbox.total} onPageChange={setPage} />}

      <PromptDialog
        open={rejecting !== null}
        title="Reject this grade change?"
        description={rejecting ? `${rejecting.user.anonymousId} stays in ${gradeLabel(rejecting.fromGrade)}. They are told the request was not approved, with your note.` : undefined}
        noteLabel="Note to the student (optional)"
        confirmLabel="Reject"
        tone="danger"
        loading={rejecting !== null && savingId === rejecting.id}
        onConfirm={(note) => rejecting && review(rejecting, "REJECT", note)}
        onCancel={() => setRejecting(null)}
      />
    </div>
  );
}
