import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import MiniBarChart from "../MiniBarChart";

describe("MiniBarChart", () => {
  it("scales bars to the largest value and lists every value in the data table", () => {
    const html = renderToStaticMarkup(
      <MiniBarChart title="Hours" bars={[{ key: "a", label: "Nov 3", value: 2 }, { key: "b", label: "Nov 10", value: 4 }]} valueHeader="Hours" />,
    );
    expect(html).toContain("height:48px");
    expect(html).toContain("height:96px");
    expect(html).toMatch(/<th scope="row"[^>]*>Nov 10<\/th><td[^>]*>4</);
  });

  it("shows the empty hint when every value is zero", () => {
    const html = renderToStaticMarkup(<MiniBarChart title="Hours" bars={[{ key: "a", label: "Nov 3", value: 0 }]} emptyHint="None yet" />);
    expect(html).toContain("None yet");
    expect(html).not.toContain("<table");
  });
});
