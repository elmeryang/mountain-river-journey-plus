import type { CityId } from '../game/types';

type Label = { x: number; y: number; w: number; h: number };

// Zooming the board 2× makes the lettering about 32% larger.
export const labelScale = (zoom:number) => Math.min(4, Math.max(1, zoom)) ** .4;

// Move only the nameplates. Keep the stations, touch targets and player fixed.
export function spaceLabels(boxes: Label[], width: number, height: number, keepInFrame = true, player?: Label) {
  for (let pass = 0; pass < 16; pass++) {
    let changed = false;
    for (let i = 0; i < boxes.length; i++) {
      const a = boxes[i]!;
      for (let j = 0; j < i; j++) {
        const b = boxes[j]!;
        const dx = a.x - b.x, dy = a.y - b.y;
        const x = (a.w + b.w)/2 + 2 - Math.abs(dx);
        if (x <= .1) continue;
        const y = (a.h + b.h)/2 + 3 - Math.abs(dy);
        if (y <= .1) continue;
        changed = true;
        if (x < y) {
          const by = Math.sign(dx || 1) * x / 2;
          a.x += by;
          b.x -= by;
        } else {
          const by = Math.sign(dy || 1) * y / 2;
          a.y += by;
          b.y -= by;
        }
      }
      if (player) {
        const dx = a.x - player.x, dy = a.y - player.y;
        const x = (player.w+a.w)/2 + 2 - Math.abs(dx);
        const y = (player.h+a.h)/2 + 2 - Math.abs(dy);
        if (x > .1 && y > .1) {
          if (x < y) a.x += Math.sign(dx || 1)*x;
          else a.y += Math.sign(dy || 1)*y;
          changed = true;
        }
      }
      if (!keepInFrame) continue;
      a.x = Math.min(width - a.w/2 - 2, Math.max(a.w/2 + 2,a.x));
      a.y = Math.min(height - a.h/2 - 4, Math.max(a.h/2 + 2,a.y));
    }
    if (!changed) break;
  }
}

// On a phone the 44px touch areas can overlap. A tap on the lettering
// takes precedence, otherwise use the closest eligible station.
export function tappedCity(viewport: HTMLElement, fallback: CityId, x: number, y: number) {
  let closest = fallback;
  let best = Infinity;
  const hit = (r: DOMRect) => r.width > 0 && r.height > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  for (const node of viewport.querySelectorAll<HTMLButtonElement>('.city:enabled')) {
    if (node.style.visibility === 'hidden') continue;
    const id = node.dataset.city as CityId;
    if (hit(node.querySelector('.place')!.getBoundingClientRect())) return id;
    const rect = node.getBoundingClientRect();
    if (!hit(rect)) continue;
    const distance = Math.hypot(x - rect.left - rect.width/2, y - rect.top - rect.height/2);
    if (distance < best) { best = distance; closest = id; }
  }
  return closest;
}
