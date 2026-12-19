import { describe, it, expect } from "vitest";
import { parseCSV, bounds, scientific, color, convergence, field, isolines } from "./data";
import { figureSVG } from "./export";
describe("Scientific plotting rules", () => {
  it("preserves imported uncertainties", () =>
    expect(parseCSV("x,y,error\n2,4,0.5\n1,2,0.2")).toEqual([
      { x: 1, y: 2, error: 0.2 },
      { x: 2, y: 4, error: 0.5 },
    ]));
  it("rejects negative uncertainties", () =>
    expect(() => parseCSV("1,2,-1\n2,3,1")).toThrow("non-negative"));
  it("requires positive values for logarithmic axes", () =>
    expect(() => bounds([{ x: 0, y: -1, error: 0 }], true, false)).toThrow("positive"));
  it("includes uncertainty in axis bounds", () =>
    expect(bounds([{ x: 1, y: 10, error: 5 }], true, true)).toEqual([1, 100]));
  it("avoids a collapsed log range for a constant power of ten", () =>
    expect(
      bounds(
        [
          { x: 0, y: 10, error: 0 },
          { x: 1, y: 10, error: 0 },
        ],
        true,
        false,
      ),
    ).toEqual([10, 100]));
  it("keeps negative linear values visible", () => {
    const [lo, hi] = bounds(
      [
        { x: 0, y: -10, error: 0 },
        { x: 1, y: -2, error: 0 },
      ],
      false,
      false,
    );
    expect(lo).toBe(-10);
    expect(hi).toBeGreaterThan(-2);
  });
  it("formats powers with scientific notation", () => expect(scientific(0.001)).toBe("10⁻³"));
  it("generates heatmap cells and contour levels", () => {
    expect(field).toHaveLength(2500);
    expect(isolines).toHaveLength(9);
    expect(color(0)).toBe("rgb(68,1,84)");
  });
  it("exports editable vectors with uncertainty and math labels", () => {
    const svg = figureSVG({
      mode: "convergence",
      points: convergence(),
      log: true,
      errors: true,
      band: true,
      comparison: true,
      xLabel: "k",
      yLabel: "\\epsilon",
      title: "Test",
    });
    expect(svg).toContain("<circle");
    expect(svg).toContain("ε");
    expect(svg).not.toContain("<image");
  });
});
