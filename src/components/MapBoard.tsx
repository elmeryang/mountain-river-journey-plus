import { memo, useEffect, useRef } from 'react';
import { CITIES, cityById } from '../data/cities';
import { EDGES } from '../data/edges';
import { TICKETS } from '../data/tickets';
import { scoringCard } from '../data/scoringCards';
import { pathEdges } from '../game/graph';
import type { PublicBoardState } from '../game/publicBoard';
import type { CityId, EdgeDef, GameState } from '../game/types';
import { LandmarkIcon } from './landmarks/LandmarkIcon';
import { PieceIcon } from './PieceIcon';

const Landscape = memo(function Landscape() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!window.WebGL2RenderingContext) return;
    let stopped = false;
    const image = new Image();
    image.src = `${import.meta.env.BASE_URL}art/atlas.webp`;
    void Promise.all([import('./terrain'), image.decode()]).then(([{ paintRelief }]) => {
      if (!stopped && ref.current) paintRelief(ref.current, image);
    }).catch(() => {
      // The same artwork is always present as a CSS underlay without WebGL.
    });
    return () => { stopped = true; };
  }, []);
  return <canvas width="1600" height="1056" aria-hidden="true" ref={ref} />;
});

function route(edge: EdgeDef) {
  const a = cityById(edge.from);
  const b = cityById(edge.to);
  const bend = edge.from === 'haikou' ? 82 : edge.to === 'harbin' ? -46 : 10;
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const midX = (a.x + b.x) / 2 - (b.y - a.y) * bend / distance;
  const midY = (a.y + b.y) / 2 + (b.x - a.x) * bend / distance;
  return `M${a.x} ${a.y} Q${midX} ${midY} ${b.x} ${b.y}`;
}

const tracks = EDGES.map(edge => ({ ...edge, d: route(edge) }));

interface Props {
  state: Pick<PublicBoardState, 'players' | 'currentPlayerIndex' | 'scoringFaceUp'> &
    Partial<Pick<GameState, 'selectedPath' | 'reachableCityIds'>>;
  onSelectCity?: (cityId: CityId) => void;
}

export function MapBoard({ state, onSelectCity }: Props) {
  const player = state.players[state.currentPlayerIndex]!;
  const target = state.selectedPath?.at(-1);
  const selected = new Set(pathEdges(state.selectedPath ?? []).map(edge => edge.id));
  const viewport = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const center = () => {
      el.scrollLeft = cityById(target ?? player.cityId).x / 1000 * el.scrollWidth - el.clientWidth / 2;
    };
    center();
    window.addEventListener('resize', center);
    return () => window.removeEventListener('resize', center);
  }, [player.id, player.cityId, target]);

  return (
    <div ref={viewport} className="viewport" role="region" aria-label="山河地图">
      <div className="map-board">
        <Landscape />
        <svg className="routes" viewBox="0 0 1000 660" fill="none" aria-hidden="true">
          {tracks.map(edge => (
            <g key={edge.id} className={selected.has(edge.id) ? 'chosen' : undefined}>
              <path d={edge.d} stroke="#704323" strokeWidth="11" opacity=".62" />
              <path d={edge.d} stroke="#fff4d8" strokeWidth="9" />
              <path d={edge.d} stroke={TICKETS[edge.color].hex} strokeWidth="6.5" />
              <path d={edge.d} stroke="#fff9e7" strokeWidth="2" strokeDasharray="7 6" opacity=".87" />
            </g>
          ))}
        </svg>
        {CITIES.map(city => {
          const canSelect = state.reachableCityIds?.includes(city.id);
          const points = state.scoringFaceUp.includes(city.id) && scoringCard(city.id)?.points;
          const here = player.cityId === city.id;
          const className = ['city', here && 'here', canSelect && 'reachable', target === city.id && 'selected']
            .filter(Boolean).join(' ');
          return (
            <button type="button" key={city.id} className={className}
              style={{ left: city.x / 10 + '%', top: city.y / 6.6 + '%' }}
              disabled={!canSelect} aria-label={city.name} aria-pressed={target === city.id}
              onClick={() => onSelectCity?.(city.id)}>
              <span className="plinth" />
              <span className="model"><LandmarkIcon cityId={city.id} size={58} /></span>
              <span className="place">{city.name}</span>
              {points && <span className="coin">{points}</span>}
            </button>
          );
        })}
        {state.players.map(p => {
          const city = cityById(p.cityId);
          const group = state.players.filter(other => other.cityId === city.id);
          const active = player.id === p.id;
          const offset = (group.indexOf(p) - (group.length - 1) / 2) * 24;
          return (
            <span key={p.id} className={active ? 'pawn active' : 'pawn'}
              style={{ left: (city.x + offset) / 10 + '%', top: Math.max(65, city.y - 40) / 6.6 + '%' }}>
              <PieceIcon pieceId={p.pieceId} size="100%" />
            </span>
          );
        })}
        <div className="legend"><b>分</b> 风物城</div>
      </div>
    </div>
  );
}
