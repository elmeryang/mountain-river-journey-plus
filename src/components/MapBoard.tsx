import { CITIES } from '../data/cities';
import { EDGES } from '../data/edges';
import { TICKETS } from '../data/tickets';
import type { CityId, GameState } from '../game/types';
import { LandmarkIcon } from './landmarks/LandmarkIcon';
import { PieceIcon } from './PieceIcon';

interface Props {
  state: GameState;
  onSelectCity: (cityId: CityId) => void;
}

export function MapBoard({ state, onSelectCity }: Props) {
  const selected = new Set(state.selectedPath ?? []);
  const reachable = new Set(state.reachableCityIds);
  const scoring = new Set(state.scoringFaceUp);

  return (
    <svg
      className="map-board"
      viewBox="0 0 920 700"
      role="img"
      aria-label="山河地图"
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      <defs>
        <linearGradient id="elev" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#d7c7a3" />
          <stop offset="55%" stopColor="#efe4cc" />
          <stop offset="100%" stopColor="#f7f1e3" />
        </linearGradient>
        <pattern id="paper" width="18" height="18" patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill="url(#elev)" />
          <circle cx="2" cy="3" r="0.6" fill="rgba(30,36,33,0.08)" />
        </pattern>
      </defs>
      <rect width="920" height="700" fill="url(#paper)" />
      <path
        d="M70 90 C140 40, 250 50, 310 90 C390 40, 520 50, 620 80 C740 40, 860 90, 880 180 C900 280, 860 360, 840 430 C820 520, 760 600, 680 650 C560 690, 430 670, 340 620 C220 640, 120 560, 90 460 C40 360, 40 220, 70 90 Z"
        fill="#e7dcc4"
        stroke="#1e2421"
        strokeWidth="2"
      />
      <path d="M90 250 C180 210, 260 230, 340 200 C430 170, 520 190, 640 170" fill="none" stroke="#4d6d82" strokeWidth="6" opacity="0.55" />
      <path d="M300 430 C400 400, 500 430, 620 410 C720 390, 800 420, 850 400" fill="none" stroke="#4d6d82" strokeWidth="7" opacity="0.5" />
      <path d="M40 300 L120 180 L180 280 L250 160 L330 270" fill="#8aa084" opacity="0.35" />
      <path d="M820 360 C860 420, 870 520, 820 620 L900 680 L900 300 Z" fill="#9bb7c4" opacity="0.45" />
      <text x="70" y="40" fill="#1e2421" fontSize="16">
        西高东低
      </text>
      <rect x="820" y="24" width="54" height="54" fill="none" stroke="#b83b2e" strokeWidth="3" />
      <text x="830" y="58" fill="#b83b2e" fontSize="20">
        山河
      </text>
      {EDGES.map((edge) => {
        const from = CITIES.find((city) => city.id === edge.from);
        const to = CITIES.find((city) => city.id === edge.to);
        if (!from || !to) {
          return null;
        }
        const highlighted =
          Boolean(state.selectedPath) &&
          selected.has(edge.from) &&
          selected.has(edge.to) &&
          pathHasEdge(state.selectedPath ?? [], edge.from, edge.to);
        return (
          <line
            key={edge.id}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={TICKETS[edge.color].hex}
            strokeWidth={highlighted ? 8 : 5}
            className={highlighted ? 'route-pulse' : undefined}
            opacity={highlighted ? 1 : 0.85}
          />
        );
      })}
      {CITIES.map((city) => {
        const occupants = state.players.filter((player) => player.cityId === city.id);
        const canSelect = reachable.has(city.id);
        return (
          <g
            key={city.id}
            transform={`translate(${city.x}, ${city.y})`}
            onClick={() => canSelect && onSelectCity(city.id)}
            style={{ cursor: canSelect ? 'pointer' : 'default' }}
          >
            <circle
              r={canSelect ? 20 : 16}
              fill={scoring.has(city.id) ? '#f3d27a' : '#fffaf0'}
              stroke={canSelect ? '#b83b2e' : '#1e2421'}
              strokeWidth={canSelect ? 3 : 1.5}
            />
            <g transform="translate(-11,-11)">
              <LandmarkIcon cityId={city.id} />
            </g>
            <text y="32" textAnchor="middle" fontSize="13" fill="#1e2421">
              {city.name}
            </text>
            {occupants.map((player, index) => (
              <g
                key={player.id}
                className="slide-piece"
                transform={`translate(${-18 + index * 14}, -34)`}
              >
                <foreignObject width="28" height="28">
                  <PieceIcon pieceId={player.pieceId} size={28} />
                </foreignObject>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function pathHasEdge(path: CityId[], a: CityId, b: CityId): boolean {
  for (let i = 0; i < path.length - 1; i += 1) {
    const left = path[i];
    const right = path[i + 1];
    if ((left === a && right === b) || (left === b && right === a)) {
      return true;
    }
  }
  return false;
}
