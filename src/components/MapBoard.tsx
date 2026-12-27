import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CAPITALS, CITIES, cityById, isStation } from '../data/cities';
import { EDGES } from '../data/edges';
import { TICKETS } from '../data/tickets';
import { scoringCard } from '../data/scoringCards';
import { pathEdges } from '../game/graph';
import { shorePath as outline } from './shore';
import { track, type Table } from './travel';
import { labelScale, tappedCity } from './mapLabels';
import { useAtlas } from './useAtlas';
import { useBoardScene } from './useBoardScene';
import type { CityId, GameState } from '../game/types';
import { LandmarkIcon } from './landmarks/LandmarkIcon';
import { PieceIcon } from './PieceIcon';

const tracks = EDGES.map(edge => ({ ...edge, ...track(edge.from, edge.to) }));

interface Props {
  state: Table & Partial<Pick<GameState, 'selectedPath' | 'reachableCityIds'>>;
  moving?: boolean;
  overview?: boolean;
  choosingGo?: boolean;
  aim?: CityId[];
  preview?: CityId[];
  onSelectCity?: (cityId: CityId) => void;
}

export function MapBoard({ state, moving, overview = false, choosingGo = false, onSelectCity, aim = state.reachableCityIds, preview = state.selectedPath ?? undefined }: Props) {
  const player = state.players[moving && state.journey ? state.journey.playerId : state.currentPlayerIndex]!;
  const viewport = useRef<HTMLDivElement>(null);
  const interactive = !!onSelectCity || overview;
  const focus = !overview && onSelectCity ? {...state, aim} : undefined;
  const { atlas, inspection, controls } = useAtlas(viewport, interactive && !moving, choosingGo, focus);
  const { canvas, attempt, ready, message, retry } = useBoardScene({
    ...state, overview, atlas, inspection: inspection?.shot, aim, preview,
  });
  const [printed, setPrinted] = useState(false);
  const zoom = ready && inspection ? inspection.zoom : atlas.zoom;
  const wide = overview || inspection?.shot.fov === 4 || (!ready && !!(atlas.x || atlas.y || atlas.zoom !== 1));
  const target = preview?.at(-1);
  const selected = new Set(pathEdges(preview ?? []).map(edge => edge.id));

  useEffect(() => {
    const el = viewport.current;
    if (!el || moving || ready) return;
    if (wide) { el.scrollLeft = 0; return; }
    const center = () => {
      const board = el.querySelector<HTMLElement>('.map-board')!;
      el.scrollLeft = cityById(target ?? player.cityId).x / 1000 * board.clientWidth - el.clientWidth / 2;
    };
    center();
    window.addEventListener('resize', center);
    return () => window.removeEventListener('resize', center);
  }, [player.id, player.cityId, target, moving, ready, wide, printed]);

  return (
    <>
      <div ref={viewport} data-zoom={wide ? atlas.zoom : undefined} data-interactive={interactive}
        style={{ '--label-scale': labelScale(zoom) } as CSSProperties}
        className={'viewport' + (ready ? ' live' : printed ? ' printed' : '') + (wide ? ' wide' : ' focused')} role="region" aria-label="山河地图">
        <div className="map-board" style={wide && !ready ? {
          width: 'calc(min(102.67cqw, 140.85cqh) * ' + atlas.zoom + ')',
          transform: 'translate(' + (-50-atlas.x/10) + '%, ' + (-50-atlas.y/6.6) + '%)',
        } : undefined}>
          {!ready && (message || printed) && <img alt="" className="printed-board"
            src={import.meta.env.BASE_URL + 'art/board.webp'} draggable={false}
            onLoad={() => setPrinted(true)} onError={() => setPrinted(false)} />}
          <div className={ready ? 'world rendered' : 'world'}>
            <svg className="sea" viewBox="0 0 1000 660" aria-hidden="true">
              <defs>
                <pattern id="waves" patternUnits="userSpaceOnUse" width="32" height="16">
                  <path d="M0 0Q8 8 16 0T32 0 M0 8Q8 16 16 8T32 8" stroke="#e7fff8" opacity=".14" fill="none" />
                </pattern>
                <clipPath id="land"><path d={outline} /></clipPath>
              </defs>
              <rect width="100%" height="100%" fill="url(#waves)" />
              <g fill="none" stroke="#fff9d2" opacity=".65">
                <g transform="translate(70 68)">
                  <circle r="36" strokeWidth="2" /><circle r="32" /><circle r="19" />
                  {Array.from({ length: 16 }, (_,i) => <path key={i} d="M0 -26v-5" transform={'rotate(' + i*22.5 + ')'} />)}
                  <path d="M0 -43L7 -7 43 0 7 7 0 43 -7 7 -43 0 -7 -7Z" fill="#166576" />
                  <path d="M0 -43V0L-7 -7ZM43 0H0L7 -7ZM0 43V0L7 7ZM-43 0H0L-7 7Z" fill="#ffefb7" />
                </g>
                {[[359,93],[395,115],[920,333],[146,535],[382,586]].map(([x,y]) =>
                  <path key={x} transform={'translate(' + x + ' ' + y + ')'} strokeWidth="2.2" strokeLinecap="round"
                    d="M0 0q8 -2 14 5q4 -9 14 -10 M-16 14q6 -1 10 3q3 -6 9 -7" />)}
              </g>
              {[50,34,21].map(w => <path d={outline} key={w} transform="translate(0,9)" strokeLinejoin="round"
                stroke="#abffe7" strokeWidth={w} opacity=".25" fill="#347f79" />)}
              <path d={outline} transform="translate(0,14)" fill="#155769" stroke="#f4ffe4" strokeWidth="2" />
              {!ready && <image clipPath="url(#land)" width="1000" height="660" href={import.meta.env.BASE_URL + 'art/atlas.webp'} />}
            </svg>
            <canvas key={attempt} ref={canvas} aria-hidden="true" />
            <div className="traveler-locator" aria-hidden="true">
              <svg viewBox="0 0 44 44" fill="none">
                <path d="M22 42 5 21 5 11 22 2 39 11 39 21Z" fill="#991e0b" stroke="#fff6d1" strokeWidth="3" strokeLinejoin="round"/>
                <path d="M22 37 8 20V13L22 6 36 13V20Z" fill="#e8471c" stroke="#ffc762" strokeWidth="2"/>
                <path d="M22 10 25 16 32 18 25 21 22 29 19 21 12 18 19 16Z" fill="#fff9c5"/>
              </svg>
            </div>
            <svg className="routes" viewBox="0 0 1000 660" fill="none" aria-hidden="true">
              {printed && !ready ? tracks.filter(edge => selected.has(edge.id)).map(edge =>
                <g key={edge.id} stroke="#fff24b" strokeWidth="2.6">
                  {Array.from({length:edge.count - 1}, (_, i) => {
                    const p = edge.point((i + 1) / edge.count);
                    return <ellipse key={i} cx={p.x} cy={p.y - 4} rx="5.8" ry="3.8" />;
                  })}
                </g>
              ) : tracks.map(edge => (
                <g key={edge.id} className={selected.has(edge.id) ? 'chosen' : undefined}>
                  <path d={edge.d} stroke="#704323" strokeWidth="11" opacity=".62" />
                  <path d={edge.d} stroke="#fff4d8" strokeWidth="9" />
                  <path d={edge.d} stroke={TICKETS[edge.color].hex} strokeWidth="6.5" />
                  <path d={edge.d} stroke="#fff9e7" strokeWidth="2" strokeDasharray="7 6" opacity=".87" />
                </g>
              ))}
            </svg>
            {CITIES.map(city => {
              const canSelect = aim?.includes(city.id);
              const points = state.scoringFaceUp.includes(city.id) && scoringCard(city.id)?.points;
              const here = player.cityId === city.id;
              const className = ['city', CAPITALS.has(city.id) && 'capital', isStation(city.id) && 'station', canSelect && 'waypoint', here && 'here', canSelect && 'reachable', target === city.id && 'selected']
                .filter(Boolean).join(' ');
              return (
                <button type="button" key={city.id} data-city={city.id} className={className}
                  style={{ left: city.x / 10 + '%', top: city.y / 6.6 + '%' }}
                  disabled={!onSelectCity || !canSelect} aria-label={city.name} aria-pressed={target === city.id}
                  onClick={e => onSelectCity?.(e.detail ? tappedCity(viewport.current!, city.id, e.clientX, e.clientY) : city.id)}>
                  <span className="plinth" />
                  {!ready && !printed && (message || !isStation(city.id)) && <span className="model"><LandmarkIcon cityId={city.id} size={58} /></span>}
                  <span className="place">{city.name}{points && <span className="coin">{points}</span>}</span>
                </button>
              );
            })}
            {state.players.map(p => {
              const city = cityById(p.cityId);
              const group = state.players.filter(other => other.cityId === city.id);
              const active = player.id === p.id;
              const slot = group.indexOf(p);
              const offset = (slot % 3 - (Math.min(3,group.length)-1)/2) * 20;
              return (
                <span key={p.id} className={active ? 'pawn active' : 'pawn'}
                  style={{ left: (city.x + offset) / 10 + '%', top: Math.max(45, city.y - 16 - Math.floor(slot/3)*18) / 6.6 + '%' }}>
                  <PieceIcon pieceId={p.pieceId} size="100%" />
                </span>
              );
            })}
          </div>
          <div className="legend"><b>分</b> 有卡城市</div>
        </div>
      </div>
      {message && <div className="map-recovery">
        <span role="status">{message}</span>
        <button type="button" onClick={retry}>重试 3D</button>
      </div>}
      {controls}
    </>
  );
}
