import {
  COLORS,
  GRID_SIZE,
  field,
  isolines,
  color,
  mathText,
  scientific,
  type Point,
  type PlotMode,
} from "./data";
import { lineStyleOptions, type LineStyle } from "./line-style";
import { markerSVG, type MarkerShape } from "./marker";
import { createSeries, seriesBounds, type DataSeries } from "./series";
export type FigureOptions = {
  series?: DataSeries[];
  lineStyle?: LineStyle;
  markerShape?: MarkerShape;
  markerFilled?: boolean;
  mode: PlotMode;
  points: Point[];
  log: boolean;
  errors: boolean;
  band: boolean;
  comparison: boolean;
  xLabel: string;
  yLabel: string;
  title: string;
};
const escape = (text: string) =>
  text.replace(
    /[<>&"]/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c] ?? c,
  );
export function figureSVG(o: FigureOptions): string {
  const w = 1000,
    h = 650 + (o.series && o.mode === "convergence" ? Math.ceil(o.series.filter((item) => item.visible).length / 3) * 26 : 0),
    l = 100,
    r = 920,
    t = 70,
    b = 555;
  const legacy = { ...createSeries("primary", "Conjugate gradient", o.points, ""),
    lineStyle: o.lineStyle ?? "both", markerShape: o.markerShape ?? "circle", markerFilled: o.markerFilled ?? false,
    errors: o.errors, band: o.band };
  const allSeries = o.series ?? [legacy, ...(o.comparison ? [{ ...legacy, id: "reference", name: "Reference solver",
    points: o.points.map((p) => ({ ...p, y: Math.exp(-p.x * 0.023), error: 0 })), color: COLORS.secondary,
    errors: false, band: false, dashed: true }] : [])];
  const visibleSeries = allSeries.filter((item) => item.visible);
  const limits = seriesBounds(o.mode === "convergence" ? allSeries : [], o.log);
  const min = limits.ymin, max = limits.ymax;
  const xmin = o.mode === "convergence" ? limits.xmin : -3,
    xmax = o.mode === "convergence" ? limits.xmax : 3;
  const X = (x: number) => l + ((x - xmin) / (xmax - xmin || 1)) * (r - l),
    Y = (y: number) =>
      b -
      (o.log
        ? (Math.log10(Math.max(min, y)) - Math.log10(min)) /
          (Math.log10(max) - Math.log10(min) || 1)
        : (y - min) / (max - min || 1)) *
        (b - t);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="white"/><style>text{font-family:Arial,sans-serif;fill:${COLORS.ink}}</style><defs><clipPath id="plot"><rect x="${l}" y="${t}" width="${r - l}" height="${b - t}"/></clipPath></defs><text x="${l}" y="35" font-size="21">${escape(o.title)}</text>`;
  for (let i = 0; i <= 5; i++) {
    const x = l + (i / 5) * (r - l),
      y = t + (i / 5) * (b - t);
    s += `<path d="M${x},${t}V${b} M${l},${y}H${r}" stroke="${COLORS.grid}"/><text x="${x}" y="${b + 25}" text-anchor="middle" font-size="13">${(xmin + (i / 5) * (xmax - xmin)).toFixed(0)}</text>`;
    const tick =
      o.mode === "convergence"
        ? o.log
          ? 10 ** (Math.log10(max) - (i / 5) * (Math.log10(max) - Math.log10(min)))
          : max - (i / 5) * (max - min)
        : 3 - (i / 5) * 6;
    s += `<text x="${l - 15}" y="${y + 5}" text-anchor="end" font-size="13">${o.mode === "convergence" && o.log ? scientific(tick) : tick.toFixed(1)}</text>`;
  }
  s += '<g clip-path="url(#plot)">';
  if (o.mode === "convergence") {
    const path = (pts: Point[]) =>
      pts.map((p, i) => `${i ? "L" : "M"}${X(p.x)},${Y(p.y)}`).join(" ");
    for (const item of visibleSeries) {
      const style = lineStyleOptions(item.lineStyle);
      const pts = item.points.filter((p) => !o.log || p.y > 0);
      s += `<g data-series="${escape(item.id)}"><title>${escape(item.name)}</title>`;
      if (item.band)
        s += `<path d="${path(pts.map((p) => ({ ...p, y: p.y + p.error })))} ${pts.slice().reverse().map((p) => `L${X(p.x)},${Y(p.y - p.error)}`).join(" ")}Z" fill="${item.color}22"/>`;
      if (style.showLine)
        s += `<path d="${path(pts)}" fill="none" stroke="${item.color}" stroke-width="2.5"${item.dashed ? ' stroke-dasharray="7 5"' : ''}/>`;
      for (const p of pts) {
        if (item.errors)
          s += `<path d="M${X(p.x)},${Y(p.y + p.error)}V${Y(p.y - p.error)} M${X(p.x) - 4},${Y(p.y + p.error)}h8 M${X(p.x) - 4},${Y(p.y - p.error)}h8" stroke="${item.color}"/>`;
        if (style.pointRadius)
          s += markerSVG(item.markerShape, item.markerFilled, X(p.x), Y(p.y), item.color);
      }
      s += '</g>';
    }
  } else {
    field.forEach((v, i) => {
      s += `<rect x="${l + ((i % GRID_SIZE) / GRID_SIZE) * (r - l)}" y="${t + (Math.floor(i / GRID_SIZE) / GRID_SIZE) * (b - t)}" width="${(r - l) / GRID_SIZE + 0.3}" height="${(b - t) / GRID_SIZE + 0.3}" fill="${color(v)}"/>`;
    });
    if (o.mode === "contours")
      for (const line of isolines)
        for (const polygon of line.coordinates)
          for (const ring of polygon)
            s += `<path d="${ring.map((p, i) => `${i ? "L" : "M"}${l + ((p[0] ?? 0) / GRID_SIZE) * (r - l)},${t + ((p[1] ?? 0) / GRID_SIZE) * (b - t)}`).join(" ")}Z" fill="none" stroke="white" stroke-width="1.2" opacity=".8"/>`;
  }
  s += `</g>${o.mode !== "convergence" ? `<defs><linearGradient id="viridis"><stop offset="0" stop-color="#440154"/><stop offset=".25" stop-color="#3b528b"/><stop offset=".5" stop-color="#21918c"/><stop offset=".75" stop-color="#5ec962"/><stop offset="1" stop-color="#fde725"/></linearGradient></defs><rect x="700" y="25" width="170" height="10" fill="url(#viridis)"/><text x="680" y="35" font-size="12">0</text><text x="880" y="35" font-size="12">1</text>` : ""}<path d="M${l},${t}V${b}H${r}" fill="none" stroke="#b5bfb7"/><text x="${(l + r) / 2}" y="${610}" text-anchor="middle" font-size="16">${escape(mathText(o.xLabel))}</text><text transform="translate(27 ${(t + b) / 2}) rotate(-90)" text-anchor="middle" font-size="16">${escape(mathText(o.yLabel))}</text></svg>`;
  if (o.series && o.mode === "convergence") {
    const legend = visibleSeries.map((item, i) => {
      const x = 100 + (i % 3) * 275, y = 650 + Math.floor(i / 3) * 26;
      return `${item.lineStyle !== "dots" ? `<path d="M${x},${y}h20" stroke="${item.color}"${item.dashed ? ' stroke-dasharray="7 5"' : ''}/>` : ""}${item.lineStyle !== "lines" ? markerSVG(item.markerShape, item.markerFilled, x + 10, y, item.color) : ""}<text x="${x + 27}" y="${y + 4}" font-size="12">${escape(item.name)}</text>`;
    }).join("");
    s = s.replace('</svg>', `${legend}</svg>`);
  }
  return s;
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function exportPNG(svg: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image(),
      url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 3000;
      c.height = Math.round(3000 * img.height / img.width);
      const ctx = c.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas is unavailable."));
        return;
      }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Image export failed."));
          return;
        }
        downloadBlob(blob, "scientific-figure.png");
        resolve();
      }, "image/png");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image export failed."));
    };
    img.src = url;
  });
}
