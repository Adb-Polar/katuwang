import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("@/components/notifications/NotificationList", () => ({
  default: () => <div data-block="notification-list" />,
}));

import LearnerNotificationsPage from "@/app/learner/notifications/page";

describe("/learner/notifications", () => {
  beforeEach(() => {
    redirectMock.mockClear();
  });

  it("shows the notification list without a reports tab", async () => {
    const html = renderToStaticMarkup(await LearnerNotificationsPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('data-block="notification-list"');
    expect(html).not.toContain("My reports");
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("sends the old ?view=reports link to the reports page", async () => {
    await expect(LearnerNotificationsPage({ searchParams: Promise.resolve({ view: "reports" }) })).rejects.toThrow("NEXT_REDIRECT");
    expect(redirectMock).toHaveBeenCalledWith("/learner/reports");
  });
});
