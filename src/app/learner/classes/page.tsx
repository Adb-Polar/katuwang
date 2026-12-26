import ClassBrowser from "@/components/learner/ClassBrowser";
import PageHeader from "@/components/ui/PageHeader";

export const metadata = {
  title: "Browse Classes | Katuwang",
};

export default async function LearnerBrowseClassesPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; topic?: string }>;
}) {
  const { subject, topic } = await searchParams;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Learner Portal"
        title="Browse classes"
        subtitle="Find a class on your topic at a time that works. Any grade level is open to you."
      />
      <ClassBrowser
        scope="browse"
        initialSubject={typeof subject === "string" ? subject : undefined}
        initialTopic={typeof topic === "string" ? topic : undefined}
      />
    </div>
  );
}
