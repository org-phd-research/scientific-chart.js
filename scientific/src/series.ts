import { bounds, COLORS, convergence, reference, type Point } from "./data";
import { lineStyleOptions, type LineStyle } from "./line-style";
import { markerOptions, type MarkerShape } from "./marker";

export type DataSeries = {
  id: string;
  name: string;
  filename: string;
  points: Point[];
  color: string;
  visible: boolean;
  lineStyle: LineStyle;
  markerShape: MarkerShape;
  markerFilled: boolean;
  errors: boolean;
  band: boolean;
  dashed: boolean;
};
const colors = [COLORS.primary, COLORS.secondary, "#c47a41", "#ad68b0", "#489aa2", "#be626c"];
export function createSeries(id: string, name: string, points: Point[], filename: string, index = 0): DataSeries {
  return { id, name, points, filename, color: colors[index % colors.length] ?? COLORS.primary,
    visible: true, lineStyle: "both", markerShape: "circle", markerFilled: false,
    errors: true, band: false, dashed: false };
}
export function initialSeries(): DataSeries[] {
  return [
    { ...createSeries("conjugate", "Conjugate gradient", convergence(), "convergence.csv"), band: true },
    { ...createSeries("reference", "Reference solver", reference(), "reference.csv", 1), errors: false, dashed: true },
  ];
}
export function updateSeries(series: DataSeries[], id: string, patch: Partial<Omit<DataSeries, "id">>): DataSeries[] {
  return series.map((item) => item.id === id ? { ...item, ...patch } : item);
}
export function seriesBounds(series: DataSeries[], log: boolean) {
  const visible = series.filter((item) => item.visible && item.points.length > 0);
  const points = visible.flatMap((item) => item.points);
  let xmin = Infinity, xmax = -Infinity;
  for (const point of points) { xmin = Math.min(xmin, point.x); xmax = Math.max(xmax, point.x); }
  if (!points.length) return { xmin: 0, xmax: 1, ymin: log ? 0.1 : 0, ymax: 1 };
  const boundPoints = visible.flatMap((item) => item.points.map((p) => ({ ...p, error: item.errors || item.band ? p.error : 0 })));
  const [ymin, ymax] = bounds(boundPoints, log, true);
  return { xmin, xmax: xmax === xmin ? xmin + 1 : xmax, ymin, ymax };
}
export function seriesDatasets(series: DataSeries[], log: boolean, ymin: number, background: string) {
  return series.filter((item) => item.visible).flatMap((item) => {
    const points = item.points.filter((p) => !log || p.y > 0);
    return [
      ...(item.band ? [
        { data: points.map((p) => ({ x: p.x, y: p.y + p.error })), borderWidth: 0, pointRadius: 0, fill: "+1", backgroundColor: `${item.color}22`, uncertainty: true },
        { data: points.map((p) => ({ x: p.x, y: log ? Math.max(ymin, p.y - p.error) : p.y - p.error })), borderWidth: 0, pointRadius: 0, uncertainty: true },
      ] : []),
      { label: item.name, data: points, borderColor: item.color, borderDash: item.dashed ? [6, 5] : [],
        ...markerOptions(item.markerShape, item.markerFilled, item.color, background),
        pointBorderColor: item.color, pointBorderWidth: 1.6, ...lineStyleOptions(item.lineStyle),
        borderWidth: 2, tension: 0.13, uncertainty: false },
    ];
  });
}