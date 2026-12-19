import { contours } from "d3-contour";
export type Point = { x: number; y: number; error: number };
export type PlotMode = "convergence" | "heatmap" | "contours";
export const COLORS = {
  primary: "#43856a",
  secondary: "#8fa4c5",
  ink: "#29342f",
  grid: "#e8ede9",
  band: "#43856a22",
};
export function convergence(): Point[] {
  return Array.from({ length: 31 }, (_, i) => ({
    x: i * 10,
    y: Math.exp(-i * 0.37) * (1 + 0.13 * Math.sin(i * 1.5)),
    error: Math.exp(-i * 0.37) * 0.17,
  }));
}
export function reference(): Point[] {
  return Array.from({ length: 31 }, (_, i) => ({ x: i * 10, y: Math.exp(-i * 0.23), error: 0 }));
}
export function scientific(value: number): string {
  if (value === 0) return "0";
  const exp = Math.floor(Math.log10(Math.abs(value)));
  const sup: Record<string, string> = {
    "-": "⁻",
    "0": "⁰",
    "1": "¹",
    "2": "²",
    "3": "³",
    "4": "⁴",
    "5": "⁵",
    "6": "⁶",
    "7": "⁷",
    "8": "⁸",
    "9": "⁹",
  };
  const mantissa = value / 10 ** exp;
  return `${Math.abs(mantissa - 1) < 0.01 ? "" : `${mantissa.toPrecision(2)} × `}10${String(exp)
    .split("")
    .map((c) => sup[c] ?? c)
    .join("")}`;
}
export function parseCSV(text: string): Point[] {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim());
  const points: Point[] = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = (lines[i] ?? "").split(",").map((s) => s.trim());
    if (i === 0 && parts[0]?.toLowerCase() === "x") continue;
    if (parts.length < 2 || parts.length > 3)
      throw new Error("Use two or three columns: x, y, error.");
    const x = Number(parts[0]),
      y = Number(parts[1]),
      error = parts.length === 3 ? Number(parts[2]) : 0;
    if (!parts[0] || !parts[1] || ![x, y, error].every(Number.isFinite) || error < 0)
      throw new Error(`Invalid values on row ${i + 1}. Error must be non-negative.`);
    points.push({ x, y, error });
  }
  if (points.length < 2) throw new Error("Include at least two data points.");
  if (points.length > 100000) throw new Error("This workspace supports up to 100,000 rows.");
  return points.sort((a, b) => a.x - b.x);
}
export function bounds(points: Point[], log: boolean, errors: boolean): [number, number] {
  let min = Infinity,
    max = -Infinity;
  for (const p of points)
    for (const value of errors ? [p.y - p.error, p.y + p.error] : [p.y]) {
      if (log && value <= 0) continue;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  if (!Number.isFinite(min)) throw new Error("Logarithmic axes require positive y values.");
  if (log) {
    const low = 10 ** Math.floor(Math.log10(min)),
      high = 10 ** Math.ceil(Math.log10(max));
    return [low, high === low ? high * 10 : high];
  }
  const low = Math.min(0, min),
    high = max === min ? max + 1 : max + Math.abs(max - min) * 0.08;
  return [low, high];
}
export const GRID_SIZE = 50;
export const field = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => {
  const x = ((i % GRID_SIZE) / (GRID_SIZE - 1)) * 6 - 3,
    y = 3 - (Math.floor(i / GRID_SIZE) / (GRID_SIZE - 1)) * 6;
  return (
    Math.exp(-((x - 0.65) ** 2 + (y + 0.4) ** 2) / 1.2) +
    0.7 * Math.exp(-((x + 1.2) ** 2 + (y - 1) ** 2) / 0.6)
  );
});
export const isolines = contours()
  .size([GRID_SIZE, GRID_SIZE])
  .thresholds([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9])(field);
const viridis = [
  [68, 1, 84],
  [59, 82, 139],
  [33, 145, 140],
  [94, 201, 98],
  [253, 231, 37],
];
export function color(value: number): string {
  const v = Math.min(1, Math.max(0, value)) * 4,
    i = Math.min(3, Math.floor(v)),
    a = viridis[i]!,
    b = viridis[i + 1]!,
    t = v - i;
  return `rgb(${a.map((c, j) => Math.round(c + ((b[j] ?? c) - c) * t)).join(",")})`;
}
export function mathText(value: string): string {
  const symbols: Record<string, string> = {
    alpha: "α",
    beta: "β",
    gamma: "γ",
    delta: "δ",
    Delta: "Δ",
    epsilon: "ε",
    sigma: "σ",
    rho: "ρ",
    phi: "φ",
    psi: "ψ",
    theta: "θ",
    lambda: "λ",
    mu: "μ",
    lVert: "‖",
    rVert: "‖",
    nabla: "∇",
    partial: "∂",
    infty: "∞",
    times: "×",
    cdot: "·",
  };
  return value
    .replace(/\\([a-zA-Z]+)/g, (_, name: string) => symbols[name] ?? "")
    .replace(/[{}$]/g, "")
    .replace(/_/g, "");
}
