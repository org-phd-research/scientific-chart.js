import { describe, expect, it } from "vitest";
import { MARKERS, markerOptions, markerSVG } from "./marker";
import { figureSVG } from "./export";

describe("marker styles", () => {
  const pointStyles = ["circle", "rect", "triangle", "rectRot", "cross", "crossRot"];
  const geometries = [
    '<circle cx="0" cy="0" r="3"/>',
    '<rect x="-2.121" y="-2.121" width="4.242" height="4.242"/>',
    '<path d="M0,-3 L2.598,1.5 L-2.598,1.5 Z"/>',
    '<path d="M-3,0 L0,-3 L3,0 L0,3 Z"/>',
    '<path d="M-3,0 H3 M0,-3 V3"/>',
    '<path d="M-2.121,-2.121 L2.121,2.121 M2.121,-2.121 L-2.121,2.121"/>',
  ];
  for (const [index, [shape]] of MARKERS.entries()) {
    it(`${shape} uses its distinct fork geometry and exports both series`, () => {
      expect(markerOptions(shape, false, "green", "white")).toEqual({ pointStyle: pointStyles[index], backgroundColor: "white" });
      expect(markerOptions(shape, true, "green", "white").backgroundColor).toBe("green");
      const svg = figureSVG({ mode: "convergence", lineStyle: "dots", markerShape: shape,
        points: [{ x: 0, y: 1, error: 0 }, { x: 1, y: .5, error: 0 }],
        log: false, errors: false, band: false, comparison: true, xLabel: "x", yLabel: "y", title: "Markers" });
      expect(svg.match(new RegExp(`data-marker="${shape}"`, "g"))).toHaveLength(4);
      expect(svg).toContain(geometries[index]);
    });
  }
  it("keeps plus and cross unfilled while closed shapes can be filled", () => {
    for (const [shape] of MARKERS) {
      expect(markerSVG(shape, true, 0, 0, "green")).toContain(`fill="${shape === "plus" || shape === "cross" ? "none" : "green"}"`);
    }
  });
  it("hides markers in lines-only exports", () => {
    expect(figureSVG({ mode: "convergence", lineStyle: "lines", markerShape: "square",
      points: [{ x: 0, y: 1, error: 0 }], log: false, errors: false, band: false,
      comparison: true, xLabel: "x", yLabel: "y", title: "Lines" })).not.toContain('data-marker=');
  });
});