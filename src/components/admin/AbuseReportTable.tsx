"use client";

import { useState } from "react";
import { useNotificationFocus } from "@/hooks/useNotificationFocus";
import NotificationFocusBanner from "@/components/ui/NotificationFocusBanner";
import { ADMIN_PAGE_SIZE } from "@/lib/pagination";
import Link from "next/link";

import { usePaginatedList } from "@/hooks/usePaginatedList";
import { useTableSort } from "@/hooks/useTableSort";
import SortableTh from "@/components/ui/SortableTh";
import AuditLogLink from "@/components/ui/AuditLogLink";
import AnonymousIdText from "@/components/ui/AnonymousIdText";
import FeedbackBanner from "@/components/ui/FeedbackBanner";
import PromptDialog from "@/components/ui/PromptDialog";
import Tabs from "@/components/ui/Tabs";
import Pagination from "@/components/ui/Pagination";
import { violationLabel } from "@/lib/reportViolations";
import { formatDateTime } from "@/lib/datetime";
import LoadingRow from "@/components/ui/LoadingRow";
import EmptyState from "@/components/ui/EmptyState";
import LoadErrorState from "@/components/ui/LoadErrorState";
import { subjectDisplayLabel } from "@/lib/displayLabels";

const PAGE_SIZE = ADMIN_PAGE_SIZE;

interface Report {
  id: string;
  targetType: "TUTOR" | "CLASS" | "LEARNER";
  violations: string[];
  details: string | null;
  status: "PENDING" | "RESOLVED" | "DISMISSED";
  resolutionNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  reporter: { anonymousId: string; role?: string };
  class: { id: string; code: string; subject: string; status: string } | null;
  tutor: { id: string; anonymousId: string } | null;
  learner: { id: string; anonymousId: string } | null;
}

const TARGET_NOUN: Record<Report["targetType"], string> = { TUTOR: "Tutor", CLASS: "Class", LEARNER: "Learner" };
/** Tutors file the learner reports; learners file the rest. */
const reporterRole = (r: Report) => (r.reporter.role === "STUDENT_TUTOR" ? "TUTOR" : "LEARNER");

type Tab = "pending" | "resolved" | "dismissed";
const TAB_STATUS: Record<Tab, string> = {
  pending: "PENDING",
  resolved: "RESOLVED",
  dismissed: "DISMISSED",
};

export default function AbuseReportTable() {
  const [tab, setTab] = useState<Tab>("pending");
  const [targetFilter, setTargetFilter] = useState<"" | Report["targetType"]>("");
  const [success, setSuccess] = useState("");
  const [resolveTarget, setResolveTarget] = useState<Report | null>(null);
  const [dismissTarget, setDismissTarget] = useState<Report | null>(null);
  const [saving, setSaving] = useState(false);
  const { focusId, clearFocus } = useNotificationFocus();
  const dateField = tab === "pending" ? "createdAt" : "reviewedAt";
  const { sort, dir, toggle } = useTableSort(dateField, tab === "pending" ? "asc" : "desc");

  const {
    data: reports,
    total,
    page,
    setPage,
    pageSize,
    setPageSize,
    loading,
    error,
    loadError,
    setError,
    refetch,
  } = usePaginatedList<Report>(
    "/api/admin/abuse-reports",
    "reports",
    { status: TAB_STATUS[tab], sort, dir, ...(targetFilter ? { targetType: targetFilter } : {}), ...(focusId ? { id: focusId } : {}) },
    PAGE_SIZE,
    "Could not retrieve abuse reports.",
    "reports",
  );

  const targetName = (r: Report) =>
    r.targetType === "TUTOR" ? (r.tutor?.anonymousId ?? "—") : r.targetType === "LEARNER" ? (r.learner?.anonymousId ?? "—") : `${r.class?.subject ? subjectDisplayLabel(r.class.subject) : "—"} · ${r.class?.code ?? "—"}`;

  const targetDetails = (r: Report) => r.targetType === "TUTOR" ? (
    r.tutor ? <AnonymousIdText id={r.tutor.anonymousId} role="TUTOR" /> : "—"
  ) : r.targetType === "LEARNER" ? (
    r.learner ? (
      <Link href={`/admin/users/${r.learner.id}`} className="hover:underline">
        <AnonymousIdText id={r.learner.anonymousId} role="LEARNER" />
      </Link>
    ) : "—"
  ) : r.class ? (
    <Link href={`/admin/classes/${r.class.id}`} className="text-primary hover:underline">
      {r.class.code} · {subjectDisplayLabel(r.class.subject)}
    </Link>
  ) : "—";

  const review = async (report: Report, decision: "RESOLVE" | "DISMISS", reviewNote?: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/abuse-reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          ...(reviewNote?.trim() ? { resolutionNote: reviewNote.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to review the report.");

      setSuccess(
        decision === "RESOLVE"
          ? `Report about ${targetName(report)} marked resolved.`
          : `Report about ${targetName(report)} dismissed.`,
      );
      setResolveTarget(null);
      setDismissTarget(null);
      refetch();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to review the report.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <FeedbackBanner variant="success" message={success || null} />
      <FeedbackBanner variant="error" message={resolveTarget || dismissTarget || loadError ? null : error || null} />

      <section className="card kt-card">
        <div className="card-body gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              tabs={[
                { key: "pending", label: "Pending" },
                { key: "resolved", label: "Resolved" },
                { key: "dismissed", label: "Dismissed" },
              ]}
              active={tab}
              onChange={(key) => setTab(key as Tab)}
            />
            <select
              aria-label="Filter by report target"
              value={targetFilter}
              onChange={(e) => setTargetFilter(e.target.value as "" | Report["targetType"])}
              className="select select-bordered w-full sm:w-auto focus:select-primary"
            >
              <option value="">All targets</option>
              <option value="TUTOR">Tutor reports</option>
              <option value="CLASS">Class reports</option>
              <option value="LEARNER">Learner reports</option>
            </select>
          </div>

          {focusId && !loading && !loadError && <NotificationFocusBanner found={reports.length > 0} onShowAll={clearFocus} />}
          {loading ? (
            <LoadingRow />
          ) : loadError ? (
            <LoadErrorState message={loadError} onRetry={refetch} />
          ) : (
            <>
            <div className="md:hidden">
              {reports.map((r) => (
                <article key={r.id} className="space-y-2 border-b border-(--kt-border) py-4 last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-(--kt-muted)">{TARGET_NOUN[r.targetType]} report</span>
                    <span className="text-sm text-(--kt-muted)">{formatDateTime(tab === "pending" ? r.createdAt : r.reviewedAt ?? r.createdAt)}</span>
                  </div>
                  <div className="font-medium">{targetDetails(r)}</div>
                  <p className="text-sm text-(--kt-muted)">Reported by <AnonymousIdText id={r.reporter.anonymousId} role={reporterRole(r)} /></p>
                  <p>{r.violations.map(violationLabel).join(", ")}</p>
                  {r.details && <p className="text-sm text-(--kt-muted) whitespace-normal break-words">{r.details}</p>}
                  {tab !== "pending" && <p className="text-sm text-(--kt-muted)">Admin note: {r.resolutionNote || "No note"}</p>}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {tab === "pending" && <>
                      <button type="button" onClick={() => setResolveTarget(r)} className="btn btn-outline btn-success min-h-11">Resolve</button>
                      <button type="button" onClick={() => setDismissTarget(r)} className="btn btn-outline btn-error min-h-11">Dismiss</button>
                    </>}
                    <AuditLogLink targetId={r.id} className="ml-auto" />
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="table">
                <thead>
                  <tr>
                    <th>Target</th>
                    <th>Reporter</th>
                    <th>Reasons</th>
                    <SortableTh
                      label={tab === "pending" ? "Filed" : "Reviewed"}
                      field={dateField}
                      sort={sort}
                      dir={dir}
                      onSort={toggle}
                    />
                    {tab !== "pending" && <th>Admin note</th>}
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r) => (
                    <tr key={r.id} className="align-top">
                      <td>
                        <div className="text-sm text-(--kt-muted)">{TARGET_NOUN[r.targetType]}</div>
                        <div className="whitespace-nowrap font-medium">
                          {r.targetType === "CLASS" ? (
                            r.class ? (
                              <Link href={`/admin/classes/${r.class.id}`} className="text-primary hover:underline">
                                {r.class.code}
                              </Link>
                            ) : (
                              "—"
                            )
                          ) : (
                            targetDetails(r)
                          )}
                        </div>
                        {r.targetType === "CLASS" && r.class && (
                          <div className="text-sm text-(--kt-muted)">{subjectDisplayLabel(r.class.subject)}</div>
                        )}
                      </td>
                      <td>
                        <AnonymousIdText id={r.reporter.anonymousId} role={reporterRole(r)} />
                      </td>
                      <td className="max-w-xs whitespace-normal">
                        <p>{r.violations.map(violationLabel).join(", ")}</p>
                        {r.details && (
                          <p className="text-sm text-(--kt-muted) mt-1 whitespace-normal">{r.details}</p>
                        )}
                      </td>
                      <td className="text-sm text-(--kt-muted)">
                        {tab === "pending"
                          ? formatDateTime(r.createdAt)
                          : r.reviewedAt
                            ? formatDateTime(r.reviewedAt)
                            : "—"}
                      </td>
                      {tab !== "pending" && (
                        <td className="max-w-xs whitespace-normal">
                          {r.resolutionNote || <span className="text-sm text-(--kt-muted)">No note</span>}
                        </td>
                      )}
                      <td>
                        <div className="flex flex-col items-end gap-1.5">
                          {tab === "pending" && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setResolveTarget(r)}
                                className="btn btn-outline btn-success"
                              >
                                Resolve
                              </button>
                              <button
                                type="button"
                                onClick={() => setDismissTarget(r)}
                                className="btn btn-outline btn-error"
                              >
                                Dismiss
                              </button>
                            </div>
                          )}
                          <AuditLogLink targetId={r.id} className="whitespace-nowrap" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {reports.length === 0 && (
              <EmptyState>{tab === "pending" ? "No reports awaiting review." : `No ${tab} reports.`}</EmptyState>
            )}
            </>
          )}

          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </section>

      <PromptDialog
        open={resolveTarget !== null}
        title="Mark this report as resolved?"
        description={
          resolveTarget
            ? `Confirms you have acted on the report about ${targetName(resolveTarget)}. The reporter is notified. Apply any suspension or ban from the Users or Classes pages.`
            : undefined
        }
        noteLabel="Note for the reporter (optional)"
        notePlaceholder="What was done."
        confirmLabel="Mark resolved"
        loading={saving}
        onConfirm={(reviewNote) => resolveTarget && review(resolveTarget, "RESOLVE", reviewNote)}
        onCancel={() => setResolveTarget(null)}
      />

      <PromptDialog
        open={dismissTarget !== null}
        title="Dismiss this report?"
        description={
          dismissTarget ? `No action is taken on ${targetName(dismissTarget)}. The reporter is notified.` : undefined
        }
        noteLabel="Note for the reporter (optional)"
        notePlaceholder="Why no action was needed."
        confirmLabel="Dismiss"
        tone="danger"
        loading={saving}
        onConfirm={(reviewNote) => dismissTarget && review(dismissTarget, "DISMISS", reviewNote)}
        onCancel={() => setDismissTarget(null)}
      />
    </div>
  );
}
