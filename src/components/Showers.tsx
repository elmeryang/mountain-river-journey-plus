import type { CSSProperties } from 'react';
import './showers.css';

const colors = ['#fcd149','#f78e3a','#e94832','#fff4b2','#65d1ae','#f58786'];
const flakes = Array.from({length: 84}, (_,i) => ({
  left: (i*47 % 101) + '%',
  color: colors[i%colors.length],
  '--sway': Math.sin(i*13) * 12 + 'vw',
  '--twirl': (i%2 ? 1 : -1) * (320 + i%5 * 170) + 'deg',
  '--delay': ((i*19%43)/33) + 's',
  '--time': (2 + (i*13%17)/11) + 's',
} as CSSProperties));

export function Showers({ kind }: {kind: 'good'|'bad'|'win'}) {
  return <div className={'showers shower-' + kind} aria-hidden="true">
    {flakes.slice(0, kind === 'win' ? 84 : 48).map((style,i) =>
      <i key={i} style={style}>
        {kind !== 'bad' && i%5 === 0 &&
          <svg viewBox="0 0 24 100" fill="none">
            <path d="M4 1C50 24 -26 23 12 47S-8 76 19 98" stroke="currentColor" strokeWidth="6" />
            <path d="M19 16L7 25M20 58L9 70" stroke="#652f25" strokeOpacity=".38" strokeWidth="5" />
          </svg>}
      </i>
    )}
  </div>;
}
