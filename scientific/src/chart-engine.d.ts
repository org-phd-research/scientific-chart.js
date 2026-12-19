export interface Scale {
  min: number;
  max: number;
  getPixelForValue(value: number): number;
  getValueForPixel(value: number): number;
}
export interface ChartInstance {
  ctx: CanvasRenderingContext2D;
  chartArea: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
  };
  scales: Record<string, Scale>;
  options: { scales: Record<string, { min?: number; max?: number }> };
  update(mode?: string): void;
  destroy(): void;
}
export class Chart implements ChartInstance {
  static version: string;
  static register(...items: unknown[]): void;
  constructor(canvas: HTMLCanvasElement, config: unknown);
  ctx: CanvasRenderingContext2D;
  chartArea: ChartInstance["chartArea"];
  scales: Record<string, Scale>;
  options: ChartInstance["options"];
  update(mode?: string): void;
  destroy(): void;
}
export const registerables: unknown[];
