import { cityById } from '../data/cities';
import { findEdge } from '../data/edges';
import type { PublicBoardState } from '../game/publicBoard';
import type { CityId, Journey } from '../game/types';

export type Table = Pick<PublicBoardState, 'players' | 'currentPlayerIndex' | 'scoringFaceUp'> &
  { journey?: Journey | null };

export function track(from: CityId, to: CityId) {
  const a = cityById(from);
  const b = cityById(to);
  const edge = findEdge(from, to);
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  const [cx, cy] = edge?.from === 'haikou' ? [706, 614]
    : edge?.from === 'xian' && edge.to === 'beijing' ? [578, 254]
    : edge?.from === 'beijing' && edge.to === 'harbin' ? [746, 158]
    : [x + 6, y - 6];
  return {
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
export const duration = (move: Journey) => 2 * focus + (move.path.length - 1) * hop;

// One camera move per confirmed route. Footfalls land on the same curves as the tracks.
export function frame(move: Journey, elapsed: number) {
  const time = Math.min(move.path.length - 1, Math.max(0, (elapsed - focus) / hop));
  const index = Math.min(move.path.length - 2, Math.floor(time));
  const t = time - index;
  const a = move.path[index]!, b = move.path[index + 1]!;
  const { x, y } = track(a, b).point(ease(t));
  const amount = ease(Math.max(0, Math.min(1, elapsed / focus, (duration(move) - elapsed) / focus)));
  const stride = Math.sin(Math.PI * 4 * t);
  return { x, y, stride, lift: 12 * Math.abs(stride),
    turn: Math.sin(t*Math.PI) * Math.sign(cityById(b).x - cityById(a).x),
    zoom: 1 + 0.78 * amount };
}
