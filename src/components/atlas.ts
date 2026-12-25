export type Atlas = { zoom: number; x: number; y: number };
export type Point = { x: number; y: number };
export const whole: Atlas = { zoom: 1, x: 0, y: 0 };
export const maxZoom = 4;

// Width and height of the overview in printed board coordinates.
export const extent = (aspect: number) => Math.max(710, 974 / aspect);

// The board point under the initial centroid stays under the moving one.
// Offsets are in printed units, independent of screen size and device DPI.
export function adjustAtlas(view: Atlas, width: number, height: number,
  ratio: number, from: Point, to = from): Atlas {
  if (!width || !height || !Number.isFinite(ratio)) return view;
  const zoom = Math.min(maxZoom, Math.max(1, view.zoom * ratio));
  if (zoom === 1) return whole;
  const span = extent(width / height);
  const adjust = (offset: number, before: number, after: number, size: number, limit: number) => {
    const shift = ((before - size/2)/view.zoom - (after - size/2)/zoom) * span/height;
    const bound = Math.min(limit, (1 - 1/zoom) * span * size / height / 2);
    return Math.max(-bound, Math.min(bound, offset + shift));
  };
  return { zoom, x: adjust(view.x, from.x, to.x, width, 448),
    y: adjust(view.y, from.y, to.y, height, 302) };
}
