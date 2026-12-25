import { PlaneGeometry, Vector3 } from 'three';

// Landscape coordinates match the 1000 × 660 printed board. The ridges follow
// the snowy west, northern wall and southern karst in the painted texture.
export function relief(x: number, y: number) {
  const west = Math.min(1, Math.max(0, 1 - x / 545));
  const north = Math.min(1, Math.max(0, 1 - y / 156));
  const ridge = Math.sin(x / 16 + Math.sin(y / 20)) + 0.6 * Math.cos((x + y) / 9);
  return 28 * west + 9 * north + (west ** 2 * 8 + north * 4) * ridge;
}

// The playable rectangle sits inside a continuous landscape with an apron
// wider than the lens at both the portrait and landscape extremes.
export const page = { x: -780, y: -590, width: 2560, height: 1840 };
export function makePlate() {
  const plate = new PlaneGeometry(page.width, page.height, 320, 230);
  const points = plate.attributes.position!;
  for (let i = 0; i < points.count; i++) {
    points.setZ(i, relief(points.getX(i) + 500, 330 - points.getY(i)));
  }
  plate.computeVertexNormals();
  return plate;
}

// Project the surface onto the exact coordinates used by touch targets.
// Miniatures retain their true depth above the surface.
export const pitch = 0.63;
export const tilt = Math.sqrt(1 - pitch * pitch);
export function ground(x: number, y: number) {
  const h = relief(x, y);
  return new Vector3(x - 500, h, (y - 330 + tilt * h) / pitch);
}
