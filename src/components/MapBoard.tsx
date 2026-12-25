import { useEffect, useRef, useState } from 'react';
import { CITIES, cityById } from '../data/cities';
import { EDGES } from '../data/edges';
import { TICKETS } from '../data/tickets';
import { scoringCard } from '../data/scoringCards';
import { adjacentCities } from '../game/movement';
import { pathEdges } from '../game/graph';
import { shorePath as outline } from './shore';
import { track, type Table } from './travel';
import { useAtlas } from './useAtlas';
import type { View } from './camera';
import type { tableScene } from './tableScene';
import type { CityId, GameState } from '../game/types';
import { LandmarkIcon } from './landmarks/LandmarkIcon';
import { PieceIcon } from './PieceIcon';

const tracks = EDGES.map(edge => ({ ...edge, d: track(edge.from, edge.to).d }));

interface Props {
  state: Table & Partial<Pick<GameState, 'selectedPath' | 'reachableCityIds'>>;
  moving?: boolean;
  overview?: boolean;
  manual?: boolean;
  aim?: CityId[];
  preview?: CityId[];
  onSelectCity?: (cityId: CityId) => void;
}

export function MapBoard({ state, moving, overview = false, manual = false, onSelectCity, aim: hints = state.reachableCityIds, preview = state.selectedPath ?? undefined }: Props) {
  const player = state.players[moving && state.journey ? state.journey.playerId : state.currentPlayerIndex]!;
  const aim = manual ? adjacentCities(preview?.at(-1) ?? player.cityId) : hints;
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof tableScene>>(undefined);
  const viewport = useRef<HTMLDivElement>(null);
  const { atlas, controls } = useAtlas(viewport, overview && !moving);
  const latest = useRef<View>({ ...state, overview, atlas, aim, preview, manual });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    latest.current = { ...state, overview, atlas, aim, preview, manual };
    scene.current?.update(latest.current);
  }, [state, overview, atlas, aim, preview, manual]);
  useEffect(() => {
    if (!window.WebGL2RenderingContext) return;
    let stopped = false;
    const surface = canvas.current!;
    const image = new Image();
    const figures = new Image();
    const greenery = new Image();
    greenery.src = import.meta.env.BASE_URL + 'art/land.webp';
    image.src = import.meta.env.BASE_URL + 'art/atlas.webp';
    figures.src = import.meta.env.BASE_URL + 'art/travelers.webp';
    const fallback = () => {
      scene.current?.dispose();
      scene.current = undefined;
      surface.parentElement!.style.transform = '';
      setReady(false);
    };
    surface.addEventListener('webglcontextlost', fallback);
    void Promise.all([import('./tableScene'), image.decode(), greenery.decode(), figures.decode()]).then(([{ tableScene }]) => {
      if (stopped) return;
      scene.current = tableScene(surface, image, greenery, figures, latest.current);
      setReady(true);
    }).catch(() => { /* SVG routes and touch targets work without a GPU. */ });
    return () => {
      stopped = true;
      surface.removeEventListener('webglcontextlost', fallback);
      scene.current?.dispose();
    };
  }, []);
  const target = preview?.at(-1);
  const selected = new Set(pathEdges(preview ?? []).map(edge => edge.id));

  useEffect(() => {
    const el = viewport.current;
    if (!el || moving || ready) return;
    if (overview) { el.scrollLeft = 0; return; }
    const center = () => {
      el.scrollLeft = cityById(target ?? player.cityId).x / 1000 * el.scrollWidth - el.clientWidth / 2;
    };
    center();
    window.addEventListener('resize', center);
    return () => window.removeEventListener('resize', center);
  }, [player.id, player.cityId, target, moving, ready, overview]);

  return (
    <>
      <div ref={viewport} data-zoom={overview ? atlas.zoom : undefined} className={'viewport' + (ready ? ' live' : '') + (overview ? ' wide' : ' focused')} role="region" aria-label="山河地图">
        <div className="map-board" style={overview && !ready ? {
          width: 'calc(min(102.67cqw, 140.85cqh) * ' + atlas.zoom + ')',
          transform: 'translate(' + (-50-atlas.x/10) + '%, ' + (-50-atlas.y/6.6) + '%)',
        } : undefined}>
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
            <canvas ref={canvas} aria-hidden="true" />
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
              const canSelect = aim?.includes(city.id) && !(manual && preview?.includes(city.id));
              const points = state.scoringFaceUp.includes(city.id) && scoringCard(city.id)?.points;
              const here = player.cityId === city.id;
              const className = ['city', canSelect && 'waypoint', here && 'here', canSelect && !manual && 'reachable', target === city.id && 'selected']
                .filter(Boolean).join(' ');
              return (
                <button type="button" key={city.id} className={className}
                  style={{ left: city.x / 10 + '%', top: city.y / 6.6 + '%' }}
                  disabled={!onSelectCity || !canSelect} aria-label={city.name} aria-pressed={target === city.id}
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
          </div>
          <div className="legend"><b>分</b> 风物城</div>
        </div>
      </div>
      {controls}
    </>
  );
}
