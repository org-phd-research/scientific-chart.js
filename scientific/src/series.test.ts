import { describe, expect, it } from "vitest";
import { createSeries, seriesBounds, seriesDatasets, updateSeries } from "./series";
import { figureSVG } from "./export";

const a = () => createSeries("a", "Experiment A", [{ x: 0, y: 2, error: 1 }, { x: 1, y: 4, error: 1 }], "a.csv");
const b = () => createSeries("b", "Experiment B", [{ x: 10, y: 20, error: 5 }, { x: 20, y: 30, error: 5 }], "b.csv", 1);

describe("independent data series", () => {
  it("changes only the selected series' style and data", () => {
    const second = b();
    const items = updateSeries([a(), second], "a", { markerShape: "diamond", lineStyle: "dots", color: "#ff0000", errors: false, band: true });
    expect(items[1]).toBe(second);
    expect(items[0]).toMatchObject({ markerShape: "diamond", lineStyle: "dots", color: "#ff0000", errors: false, band: true });
    const datasets = seriesDatasets(items, false, 0, "white").filter((d) => !d.uncertainty);
    expect(datasets[0]).toMatchObject({ label: "Experiment A", pointStyle: "rectRot", showLine: false, borderColor: "#ff0000" });
    expect(datasets[1]).toMatchObject({ label: "Experiment B", pointStyle: "circle", showLine: true });
    const replacement = [{ x: 0, y: 9, error: 0 }, { x: 1, y: 10, error: 0 }];
    const replaced = updateSeries(items, "a", { points: replacement, filename: "replacement.csv" });
    expect(replaced[0]).toMatchObject({ points: replacement, markerShape: "diamond", color: "#ff0000" });
    expect(replaced[1]).toBe(second);
  });
  it("fits all visible series and excludes hidden series from rendering and bounds", () => {
    expect(seriesBounds([a(), b()], false)).toEqual({ xmin: 0, xmax: 20, ymin: 0, ymax: 37.72 });
    const hidden = updateSeries([a(), b()], "b", { visible: false });
    expect(seriesBounds(hidden, false)).toEqual({ xmin: 0, xmax: 1, ymin: 0, ymax: 5.32 });
    expect(seriesDatasets(hidden, false, 0, "white")).toHaveLength(1);
    expect(seriesBounds(hidden.map((s) => ({ ...s, visible: false })), true)).toEqual({ xmin: 0, xmax: 1, ymin: .1, ymax: 1 });
  });
  it("includes uncertainty only for series with bars or bands enabled", () => {
    const item = { ...a(), points: [{ x: 0, y: 10, error: 100 }], errors: false, band: false };
    expect(seriesBounds([item], false).ymax).toBe(11);
    expect(seriesBounds([{ ...item, band: true }], false).ymax).toBeGreaterThan(110);
  });
  it("exports each visible series with its own style, color and name", () => {
    const items = updateSeries([a(), b()], "a", { lineStyle: "dots", markerShape: "diamond", color: "#ff0000", errors: false });
    const svg = figureSVG({ mode: "convergence", series: items, points: [], log: false, errors: false, band: false, comparison: false, xLabel: "x", yLabel: "y", title: "Two series" });
    const first = svg.split('<g data-series="a">')[1]?.split('</g>')[0];
    expect(first).toContain('data-marker="diamond"');
    expect(first).toContain('stroke="#ff0000"');
    expect(first).not.toContain('stroke-width="2.5"');
    expect(svg).toContain('<title>Experiment B</title>');
    expect(svg).toContain('data-marker="circle"');
    const hiddenSvg = figureSVG({ mode: "convergence", series: updateSeries(items, "b", { visible: false }), points: [], log: false, errors: false, band: false, comparison: false, xLabel: "x", yLabel: "y", title: "One series" });
    expect(hiddenSvg).not.toContain('Experiment B');
    expect(hiddenSvg).not.toContain('data-series="b"');
  });
});