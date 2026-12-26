// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import DumbbellChart, { type DumbbellRow } from "../DumbbellChart";

let host: HTMLDivElement, root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

const rows: DumbbellRow[] = [
  { key: "f", label: "Fractions", group: "MATH", pre: 40, post: 80, gain: 40 },
  { key: "c", label: "Cells", group: "SCIENCE", pre: 60, post: 50, gain: -10 },
  { key: "p", label: "Percent", group: "MATH", pre: null, post: null, gain: null },
];
const groups = [{ value: "MATH", label: "Mathematics" }, { value: "SCIENCE", label: "Science" }];
const plotted = () => [...host.querySelectorAll('[role="img"]')].map((e) => e.getAttribute("aria-label"));

it("plots each row's pre and post score with its gain", async () => {
  await act(async () => root.render(h(DumbbellChart, { title: "By topic", rows, groups })));
  expect(plotted()).toEqual(["Fractions: pre-test 40%, post-test 80%", "Cells: pre-test 60%, post-test 50%"]);
  const badges = [...host.querySelectorAll(".kt-delta")].map((b) => [b.textContent, b.getAttribute("data-dir")]);
  expect(badges).toEqual([["+40 pts", "up"], ["-10 pts", "down"]]);
  expect(host.textContent).toContain("Not enough data yet");
});

it("filters rows with the group buttons", async () => {
  await act(async () => root.render(h(DumbbellChart, { title: "By topic", rows, groups })));
  const science = [...host.querySelectorAll("button")].find((b) => b.textContent === "Science")!;
  await act(async () => science.click());
  expect(science.getAttribute("aria-pressed")).toBe("true");
  expect(plotted()).toEqual(["Cells: pre-test 60%, post-test 50%"]);
});

it("shows no filter buttons for a single group, and the empty hint with no rows", async () => {
  await act(async () => root.render(h(DumbbellChart, { title: "By topic", rows: [], groups: groups.slice(0, 1), emptyHint: "Nothing yet" })));
  expect(host.querySelector('[role="group"]')).toBeNull();
  expect(host.textContent).toContain("Nothing yet");
});
