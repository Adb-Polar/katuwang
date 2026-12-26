import PageHeader from "@/components/ui/PageHeader";
import MyReportsList from "@/components/reports/MyReportsList";

export const metadata = {
  title: "My Reports | Katuwang",
};

export default function LearnerReportsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Learner Portal"
        title="My reports"
        subtitle="Reports you sent to the administrators about tutors or classes, and what happened to each."
      />
      <MyReportsList endpoint="/api/learner/reports" />
    </div>
  );
}
