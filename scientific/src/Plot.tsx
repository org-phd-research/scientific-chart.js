import { useEffect, useRef } from "react";
import type { ChartInstance } from "./chart-engine";
import { lineStyleOptions, type LineStyle } from "./line-style";
import { markerOptions, type MarkerShape } from "./marker";
import {
  COLORS,
  field,
  GRID_SIZE,
  isolines,
  color,
  reference,
  scientific,
  type PlotMode,
  type Point,
  bounds,
} from "./data";
export type PlotProps = {
  dark: boolean;
  lineStyle: LineStyle;
  markerShape: MarkerShape;
  markerFilled: boolean;
  mode: PlotMode;
  points: Point[];
  log: boolean;
  errors: boolean;
  band: boolean;
  comparison: boolean;
  reset: number;
  onReady: (version: string) => void;
};
export function Plot(p: PlotProps) {
  const palette = p.dark
    ? {
        primary: "#87c8a8",
        secondary: "#9cb8df",
        grid: "#2b3b34",
        band: "#87c8a825",
        tick: "#a6b8ae",
        border: "#41564b",
        point: "#192720",
      }
    : { ...COLORS, tick: "#7a867e", border: "#bcc7c0", point: "white" };
  const canvas = useRef<HTMLCanvasElement>(null),
    chart = useRef<ChartInstance | null>(null);
  const ready = useRef(p.onReady);
  ready.current = p.onReady;
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    void import("./chart-engine.js").then(({ Chart, registerables }) => {
      if (disposed || !canvas.current) return;
      Chart.register(...registerables);
      const [ymin, ymax] = bounds(p.points, p.mode === "convergence" && p.log, p.errors || p.band);
      const points = p.points.filter((v) => !p.log || v.y > 0);
      const scientificPlugin = {
        id: "scientificExtensions",
        afterDatasetsDraw(c: ChartInstance) {
          const { ctx, chartArea: a, scales } = c;
          const sx = scales["x"],
            sy = scales["y"];
          if (!sx || !sy) return;
          ctx.save();
          ctx.beginPath();
          ctx.rect(a.left, a.top, a.width, a.height);
          ctx.clip();
          if (p.mode !== "convergence") {
            field.forEach((v, i) => {
              ctx.fillStyle = color(v);
              const x = sx.getPixelForValue(-3 + ((i % GRID_SIZE) / GRID_SIZE) * 6),
                x2 = sx.getPixelForValue(-3 + (((i % GRID_SIZE) + 1) / GRID_SIZE) * 6),
                y = sy.getPixelForValue(3 - (Math.floor(i / GRID_SIZE) / GRID_SIZE) * 6),
                y2 = sy.getPixelForValue(3 - ((Math.floor(i / GRID_SIZE) + 1) / GRID_SIZE) * 6);
              ctx.fillRect(x, y, x2 - x + 0.5, y2 - y + 0.5);
            });
            if (p.mode === "contours") {
              ctx.strokeStyle = "#ffffffc0";
              ctx.lineWidth = 1.2;
              for (const line of isolines)
                for (const polygon of line.coordinates)
                  for (const ring of polygon) {
                    ctx.beginPath();
                    ring.forEach((v, i) => {
                      const x = sx.getPixelForValue(-3 + ((v[0] ?? 0) / GRID_SIZE) * 6),
                        y = sy.getPixelForValue(3 - ((v[1] ?? 0) / GRID_SIZE) * 6);
                      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
                    });
                    ctx.stroke();
                  }
            }
          } else if (p.errors) {
            ctx.strokeStyle = palette.primary;
            ctx.lineWidth = 1;
            for (const point of points) {
              const x = sx.getPixelForValue(point.x),
                y1 = sy.getPixelForValue(point.y + point.error),
                y2 = sy.getPixelForValue(
                  p.log ? Math.max(ymin, point.y - point.error) : point.y - point.error,
                );
              ctx.beginPath();
              ctx.moveTo(x, y1);
              ctx.lineTo(x, y2);
              ctx.moveTo(x - 3, y1);
              ctx.lineTo(x + 3, y1);
              ctx.moveTo(x - 3, y2);
              ctx.lineTo(x + 3, y2);
              ctx.stroke();
            }
          }
          ctx.restore();
        },
      };
      const ds =
        p.mode === "convergence"
          ? [
              ...(p.band
                ? [
                    {
                      data: points.map((v) => ({ x: v.x, y: v.y + v.error })),
                      borderWidth: 0,
                      pointRadius: 0,
                      fill: "+1",
                      backgroundColor: palette.band,
                    },
                    {
                      data: points.map((v) => ({
                        x: v.x,
                        y: p.log ? Math.max(ymin, v.y - v.error) : v.y - v.error,
                      })),
                      borderWidth: 0,
                      pointRadius: 0,
                    },
                  ]
                : []),
              {
                label: "Conjugate gradient",
                data: points,
                borderColor: palette.primary,
                ...markerOptions(p.markerShape, p.markerFilled, palette.primary, palette.point),
                pointBorderColor: palette.primary,
                pointBorderWidth: 1.6,
                ...lineStyleOptions(p.lineStyle),
                borderWidth: 2,
                tension: 0.13,
              },
              ...(p.comparison
                ? [
                    {
                      label: "Reference solver",
                      data: reference(),
                      borderColor: palette.secondary,
                      borderDash: [6, 5],
                      borderWidth: 1.8,
                      ...markerOptions(p.markerShape, p.markerFilled, palette.secondary, palette.point),
                      pointBorderColor: palette.secondary,
                      pointBorderWidth: 1.6,
                      ...lineStyleOptions(p.lineStyle),
                    },
                  ]
                : []),
            ]
          : [];
      const c = new Chart(canvas.current, {
        type: "line",
        data: { datasets: ds },
        plugins: [scientificPlugin],
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          parsing: false,
          normalized: true,
          layout: { padding: { top: 12, right: 14, bottom: 6 } },
          plugins: {
            legend: { display: false },
            tooltip: {
              filter: (item: { datasetIndex: number }) => !p.band || item.datasetIndex >= 2,
            },
          },
          scales: {
            x: {
              type: "linear",
              min: p.mode === "convergence" ? (points[0]?.x ?? 0) : -3,
              max: p.mode === "convergence" ? (points.at(-1)?.x ?? 300) : 3,
              grid: { color: palette.grid },
              border: { color: palette.border },
              ticks: { color: palette.tick, font: { size: 11 }, maxTicksLimit: 7 },
            },
            y: {
              type: p.mode === "convergence" && p.log ? "logarithmic" : "linear",
              min: p.mode === "convergence" ? ymin : -3,
              max: p.mode === "convergence" ? ymax : 3,
              grid: { color: palette.grid },
              border: { display: false },
              ticks: {
                color: palette.tick,
                font: { size: 11 },
                callback: (v: number) => (p.mode === "convergence" && p.log ? scientific(v) : v),
                maxTicksLimit: 8,
              },
            },
          },
        },
      });
      chart.current = c;
      const el = canvas.current;
      const zoom = (factor: number, px: number, py: number) => {
        for (const axis of ["x", "y"]) {
          const s = c.scales[axis];
          if (!s) continue;
          const log = axis === "y" && p.mode === "convergence" && p.log;
          const tr = (v: number) => (log ? Math.log10(v) : v),
            inv = (v: number) => (log ? 10 ** v : v);
          const value = s.getValueForPixel(axis === "x" ? px : py),
            anchor = tr(value),
            lo = tr(s.min),
            hi = tr(s.max);
          const span = (hi - lo) * factor;
          if (span < 1e-8 || span > 1e9) continue;
          c.options.scales[axis] = {
            ...c.options.scales[axis],
            min: inv(anchor + (lo - anchor) * factor),
            max: inv(anchor + (hi - anchor) * factor),
          };
        }
        c.update("none");
      };
      const wheel = (e: WheelEvent) => {
        e.preventDefault();
        const r = el.getBoundingClientRect();
        zoom(
          Math.exp(
            Math.max(
              -100,
              Math.min(100, e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1)),
            ) * 0.0015,
          ),
          e.clientX - r.left,
          e.clientY - r.top,
        );
      };
      el.addEventListener("wheel", wheel, { passive: false });
      const pointers = new Map<number, { x: number; y: number }>();
      let lastDistance = 0;
      const down = (e: PointerEvent) => {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        el.setPointerCapture(e.pointerId);
        lastDistance = 0;
      };
      const move = (e: PointerEvent) => {
        const prev = pointers.get(e.pointerId);
        if (!prev) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const values = [...pointers.values()];
        if (values.length === 2) {
          const a = values[0]!,
            b = values[1]!,
            distance = Math.hypot(a.x - b.x, a.y - b.y),
            r = el.getBoundingClientRect();
          if (lastDistance > 0)
            zoom(lastDistance / distance, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
          lastDistance = distance;
        } else {
          for (const axis of ["x", "y"]) {
            const s = c.scales[axis];
            if (!s) continue;
            const log = axis === "y" && p.mode === "convergence" && p.log;
            const tr = (v: number) => (log ? Math.log10(v) : v),
              inv = (v: number) => (log ? 10 ** v : v);
            const delta =
              axis === "x"
                ? (e.clientX - prev.x) / c.chartArea.width
                : -(e.clientY - prev.y) / c.chartArea.height;
            const shift = delta * (tr(s.max) - tr(s.min));
            c.options.scales[axis] = {
              ...c.options.scales[axis],
              min: inv(tr(s.min) - shift),
              max: inv(tr(s.max) - shift),
            };
          }
          c.update("none");
        }
      };
      const up = (e: PointerEvent) => {
        pointers.delete(e.pointerId);
        lastDistance = 0;
      };
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      cleanup = () => {
        el.removeEventListener("wheel", wheel);
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        c.destroy();
        chart.current = null;
      };
      ready.current(Chart.version);
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [p.mode, p.points, p.log, p.errors, p.band, p.comparison, p.reset, p.dark, p.lineStyle, p.markerShape, p.markerFilled]);
  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={
        p.mode === "convergence"
          ? "Convergence plot with scientific axes and uncertainties"
          : `${p.mode} of a two-dimensional scalar field`
      }
    />
  );
}
