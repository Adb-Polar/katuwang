import PageHeader from "@/components/ui/PageHeader";
import GradeChangeInbox from "@/components/admin/GradeChangeInbox";

export const metadata = {
  title: "Grade changes | Katuwang",
};

export default function AdminGradeChangesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin Portal"
        title="Grade changes"
        subtitle="Learners and tutors ask here to change their grade level. Check the request against school records, then approve or reject it."
      />
      <GradeChangeInbox />
    </div>
  );
}
