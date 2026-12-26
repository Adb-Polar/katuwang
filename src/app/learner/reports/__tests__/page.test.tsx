import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const { listProps } = vi.hoisted(() => ({ listProps: vi.fn() }));

vi.mock("@/components/reports/MyReportsList", () => ({
  default: (props: { endpoint?: string }) => {
    listProps(props);
    return <div data-block="reports-list" />;
  },
}));

import LearnerReportsPage from "@/app/learner/reports/page";

describe("/learner/reports", () => {
  it("renders the learner's own reports list from the learner endpoint", () => {
    const html = renderToStaticMarkup(<LearnerReportsPage />);
    expect(html).toContain("My reports");
    expect(html).toContain('data-block="reports-list"');
    expect(listProps).toHaveBeenCalledWith(expect.objectContaining({ endpoint: "/api/learner/reports" }));
  });
});
