export type LineStyle = "both" | "dots" | "lines";

export function lineStyleOptions(style: LineStyle) {
  return {
    showLine: style !== "dots",
    pointRadius: style === "lines" ? 0 : 3,
    pointHoverRadius: style === "lines" ? 0 : 5,
  };
}