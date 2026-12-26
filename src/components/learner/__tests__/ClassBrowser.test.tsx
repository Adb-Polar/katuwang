// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ClassBrowser from "../ClassBrowser";

const { list } = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock("@/hooks/usePaginatedList", () => ({ usePaginatedList: list }));
vi.mock("@/hooks/useSubjectCatalog", () => ({
  useSubjectCatalog: () => ({
    subjects: [{ slug: "MATH", name: "Mathematics" }],
    topicsFor: (slug: string) => (slug === "MATH" ? ["Fractions"] : []),
    loading: false,
    error: null,
    retry: vi.fn(),
  }),
}));

let host: HTMLDivElement, root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  list.mockReturnValue({ data: [], meta: {}, total: 0, page: 1, setPage: vi.fn(), pageSize: 10, setPageSize: vi.fn(), loading: false, error: null, refetch: vi.fn() });
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

const select = (label: string) => host.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!;

it("starts filtered to the subject and topic it was given", async () => {
  await act(async () => root.render(h(ClassBrowser, { scope: "browse", initialSubject: "MATH", initialTopic: "Fractions" })));
  expect(select("Subject").value).toBe("MATH");
  expect(select("Topic").value).toBe("Fractions");
  expect(list.mock.calls.at(-1)?.[2]).toMatchObject({ scope: "browse", subject: "MATH", topic: "Fractions" });
});

it("keeps a topic that is no longer in the catalog selectable", async () => {
  await act(async () => root.render(h(ClassBrowser, { scope: "browse", initialSubject: "MATH", initialTopic: "Old topic" })));
  expect(select("Topic").value).toBe("Old topic");
});

it("ignores a topic given without a subject", async () => {
  await act(async () => root.render(h(ClassBrowser, { scope: "browse", initialTopic: "Fractions" })));
  expect(list.mock.calls.at(-1)?.[2]).not.toHaveProperty("topic");
});
