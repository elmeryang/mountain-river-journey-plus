import type { CSSProperties } from 'react';
import type { Encounter } from '../data/encounters';
import './particles.css';

// Fixed trajectories keep the burst stable when the display receives new snapshots.
const spray = Array.from({ length: 40 }, (_, i) => {
  const angle = i * 2.4;
  const speed = .78 + (i * 23 % 19) / 36;
  return {
    '--x': Math.cos(angle) * speed,
    '--y': Math.sin(angle) * speed,
    '--spin': (i % 2 ? 1 : -1) * (120 + 9 * i) + 'deg',
    '--size': (.66 + .15 * (i % 6)) + 'em',
    '--delay': (i % 3 === 0 ? .64 : .02) + (i * 7 % 13) * .018 + 's',
    '--life': 1.3 + (i * 13 % 9) * .16 + 's',
  } as CSSProperties;
});

export function Particles({ event }: { event?: Encounter }) {
  const kind = !event ? 'award' : event.cityId === 'harbin' ? 'snow'
    : event.outcome === 'good' ? 'glow' : event.cityId === 'dunhuang' ? 'sand' : 'wind';
  return <div aria-hidden="true" className={'particles ' + kind}>
    {spray.map((style, index) => <i key={index} style={style} />)}
  </div>;
}
