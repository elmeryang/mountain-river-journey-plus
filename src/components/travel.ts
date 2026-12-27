import { CubicBezierCurve, Vector2 } from 'three';
import { cityById } from '../data/cities';
import { findEdge } from '../data/edges';
import type { PublicBoardState } from '../game/publicBoard';
import type { CityId, Journey } from '../game/types';

export type Table = Pick<PublicBoardState, 'players' | 'currentPlayerIndex' | 'scoringFaceUp'> &
  { journey?: Journey | null; encounter?: PublicBoardState['encounter'] };

// Route the original sea crossing outside the new harbour stops. Spacing
// by arc length keeps the stepping stones even on the tight eastern bend.
const port = (id:CityId) => new Vector2(cityById(id).x,cityById(id).y);
const crossing = new CubicBezierCurve(port('haikou'),new Vector2(670,690),new Vector2(795,622),port('xiamen'));

// Use the edge's declared direction for both outbound and return travel.
type Bends = Partial<Record<CityId, [number, number]>>;
const bends: Partial<Record<CityId, Bends>> = {
  chengdu: { lijiang: [461, 464] },
  lhasa: { lijiang: [316, 480] },
  chongqing: { wuhan: [580, 390] },
  fuzhou: { taiwan: [760, 472] },
  xiamen: { taiwan: [729, 516], hongkong: [645, 549] },
  guangzhou: { hongkong: [638, 566], macau: [603, 560], haikou: [572, 556] },
  macau: { hongkong: [658, 609] },
  xian: { beijing: [598, 296] },
  zhengzhou: { wuhan: [603, 369], nanjing: [687, 309] },
  wuhan: { nanjing: [706, 410] },
  korla: { golmud: [264, 299] },
  zhangjiakou: { shijiazhuang: [588, 229], hulunbuir: [603, 81] },
  beijing: { harbin: [746, 158], shenyang: [732, 201] },
};

export function track(from: CityId, to: CityId) {
  const a = cityById(from);
  const b = cityById(to);
  const edge = findEdge(from, to);
  if (edge?.from==='haikou' && edge.to==='xiamen') {
    const forward=from==='haikou';
    const [p,q]=forward ? [crossing.v1,crossing.v2] : [crossing.v2,crossing.v1];
    return {
      count:Math.round(crossing.getLength()/13),
      d:`M${a.x} ${a.y} C${p.x} ${p.y} ${q.x} ${q.y} ${b.x} ${b.y}`,
      point:(t:number)=>crossing.getPointAt(forward ? t : 1-t),
    };
  }
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  const bend = edge && bends[edge.from]?.[edge.to];
  const [cx, cy] = bend ?? [x + 6, y - 6];
  return {
    count: Math.round(Math.hypot(b.x-a.x, b.y-a.y) / 13),
    d: `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`,
    point(t: number) {
      const s = 1 - t;
      return { x: s*s*a.x + 2*s*t*cx + t*t*b.x, y: s*s*a.y + 2*s*t*cy + t*t*b.y };
    },
  };
}

const ease = (t: number) => t * t * (3 - 2*t);
const hop = 740;
const focus = 350;
const stepsPerHop = 4;
// At each multiple of π the foot touches down. Use the same clock for audio.
export const footfalls = (legs: number) =>
  Array.from({ length: legs * stepsPerHop }, (_, i) => (focus + (i + 1) * hop / stepsPerHop) / 1000);
export const duration = (move: Journey) => 2 * focus + (move.path.length - 1) * hop;

// One camera move per confirmed route. Footfalls land on the same curves as the tracks.
export function frame(move: Journey, elapsed: number) {
  const time = Math.min(move.path.length - 1, Math.max(0, (elapsed - focus) / hop));
  const index = Math.min(move.path.length - 2, Math.floor(time));
  const t = time - index;
  const a = move.path[index]!, b = move.path[index + 1]!;
  const { x, y } = track(a, b).point(ease(t));
  const amount = ease(Math.max(0, Math.min(1, elapsed / focus, (duration(move) - elapsed) / focus)));
  const stride = Math.sin(Math.PI * stepsPerHop * t);
  // The display plinth is in front of the station. Ease onto the stepping
  // stones once clear of its roof, less on short or north-south crossings.
  const dx = cityById(b).x - cityById(a).x;
  const onTrack = Math.sin(Math.PI*t)**2 * Math.min(1, Math.abs(dx)/112);
  return { x, y, stride, onTrack, lift: 12 * Math.abs(stride),
    turn: Math.sin(t*Math.PI) * Math.sign(dx),
    zoom: 1 + 0.78 * amount };
}
