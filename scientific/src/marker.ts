export const MARKERS = [
  ["circle", "Circle"], ["square", "Square"], ["triangle", "Triangle"],
  ["diamond", "Diamond"], ["plus", "Plus"], ["cross", "Cross"],
] as const;
export type MarkerShape = typeof MARKERS[number][0];

export function markerOptions(shape: MarkerShape, filled: boolean, ink: string, background: string) {
  const styles = { circle: "circle", square: "rect", triangle: "triangle", diamond: "rectRot", plus: "cross", cross: "crossRot" } as const;
  return { pointStyle: styles[shape], backgroundColor: filled ? ink : background };
}

// Matches the fork's point geometry at radius 3; also used for shape previews.
export function markerSVG(shape: MarkerShape, filled: boolean, x: number, y: number, ink: string, background = "white") {
  const geometry: Record<MarkerShape, string> = {
    circle: '<circle cx="0" cy="0" r="3"/>',
    square: '<rect x="-2.121" y="-2.121" width="4.242" height="4.242"/>',
    triangle: '<path d="M0,-3 L2.598,1.5 L-2.598,1.5 Z"/>',
    diamond: '<path d="M-3,0 L0,-3 L3,0 L0,3 Z"/>',
    plus: '<path d="M-3,0 H3 M0,-3 V3"/>',
    cross: '<path d="M-2.121,-2.121 L2.121,2.121 M2.121,-2.121 L-2.121,2.121"/>',
  };
  const fill = shape === "plus" || shape === "cross" ? "none" : filled ? ink : background;
  return `<g data-marker="${shape}" transform="translate(${x} ${y})" fill="${fill}" stroke="${ink}" stroke-width="1.5">${geometry[shape]}</g>`;
}