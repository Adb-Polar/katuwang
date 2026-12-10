import { redirect } from "next/navigation";
import { Suspense } from "react";
import PageHeader from "@/components/ui/PageHeader";
import NotificationList from "@/components/notifications/NotificationList";

export const metadata = {
  title: "Notifications | Katuwang",
};

export default async function LearnerNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  // Reports used to be a tab here; old links still land on the reports page.
  if ((await searchParams).view === "reports") redirect("/learner/reports");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Mga abiso"
        title="Notifications"
        subtitle="Updates about your classes and tests."
      />
      <Suspense fallback={<p role="status" className="text-sm text-(--kt-muted)">Loading…</p>}><NotificationList /></Suspense>
    </div>
  );
}
