"use client";

/** Shown above a list narrowed to the item a notification pointed at. */
export default function NotificationFocusBanner({
  found,
  onShowAll,
}: {
  found: boolean;
  onShowAll: () => void;
}) {
  return (
    <div role="status" className="alert alert-info mb-4 flex flex-wrap items-center justify-between gap-3">
      <span>
        {found
          ? "Showing the item from your notification."
          : "The item from your notification isn't in this tab. It may already have been handled; try another tab."}
      </span>
      <button type="button" className="btn btn-sm btn-outline" onClick={onShowAll}>
        Show all
      </button>
    </div>
  );
}
