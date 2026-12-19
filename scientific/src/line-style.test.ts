import { describe, expect, it } from "vitest";
import { lineStyleOptions, type LineStyle } from "./line-style";
import { figureSVG } from "./export";

describe("line plot styles", () => {
  const cases = [
    ["dots", false, 3],
    ["lines", true, 0],
    ["both", true, 3],
  ] as const;

  for (const [style, showLine, pointRadius] of cases) {
    it(`${style} draws the selected marks on the plot and in exports`, () => {
      expect(lineStyleOptions(style)).toEqual({
        showLine,
        pointRadius,
        pointHoverRadius: pointRadius ? 5 : 0,
      });
      const svg = exportStyle(style);
      expect((svg.match(/<circle /g) ?? []).length).toBe(pointRadius ? 4 : 0);
      expect(svg.includes('stroke-width="2.5"')).toBe(showLine);
      expect(svg.includes('stroke-dasharray="7 5"')).toBe(showLine);
    });
  }
});

function exportStyle(lineStyle: LineStyle) {
  return figureSVG({
    mode: "convergence", lineStyle,
    points: [{ x: 0, y: 1, error: 0.1 }, { x: 1, y: 0.5, error: 0.1 }],
    log: false, errors: false, band: false, comparison: true,
    xLabel: "x", yLabel: "y", title: "Style test",
  });
}