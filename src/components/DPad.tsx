import { useRef, useState, type PointerEvent } from 'react';
import { cityById } from '../data/cities';
import { TICKETS } from '../data/tickets';
import { pathEdges } from '../game/graph';
import { stepCost } from '../game/movement';
import type { CityId, GameAction, GameState } from '../game/types';

interface Props {
  state: GameState;
  dispatch: (action: GameAction) => void;
  rolling?: boolean;
}

// Snap to the nearest bearing. A longer pull favors the more distant
// station when two affordable routes point in nearly the same direction.
export function pointCity(from: CityId, options: CityId[], dx: number, dy: number) {
  const size = Math.hypot(dx,dy);
  if (size < 8) return;
  const start = cityById(from);
  let winner: CityId | undefined;
  let best = -Infinity;
  for (const id of options) {
    const city = cityById(id);
    const x = city.x-start.x, y = city.y-start.y;
    const distance = Math.hypot(x,y);
    const alignment = (dx*x + dy*y)/(size*distance);
    const score = alignment - .16*Math.abs(Math.min(1,size/68) - Math.min(1,distance/270));
    if (score > best) { best = score; winner = id; }
  }
  return winner;
}

export function DPad({ state, dispatch, rolling }: Props) {
  const player = state.players[state.currentPlayerIndex]!;
  const path = state.selectedPath;
  const cost = stepCost(player);
  const canMove = state.reachableCityIds.length > 0;
  const held = useRef<number | null>(null);
  const [offset,setOffset] = useState({x:0,y:0});
  const target = path?.at(-1);
  const origin = cityById(player.cityId);
  const angle = target ? Math.atan2(cityById(target).y-origin.y, cityById(target).x-origin.x) : 0;

  function drag(e: PointerEvent<HTMLButtonElement>) {
    if (held.current !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX-rect.left-rect.width/2, y = e.clientY-rect.top-rect.height/2;
    const scale = Math.min(1,rect.width*.25/Math.max(1,Math.hypot(x,y)));
    setOffset({x:x*scale, y:y*scale});
    const cityId = pointCity(player.cityId, state.reachableCityIds,x,y);
    if (cityId && cityId !== target) dispatch({type:'SELECT_CITY', cityId});
  }
  function end() { held.current = null; setOffset({x:0,y:0}); }
  return (
    <section className="route-controls" aria-label="方向键控制">
      {rolling ? <b className="throwing">掷骰中…</b> : state.phase === 'awaitMove' ? (
        <>
          <div className="route-picker">
            <button aria-label="上一项" disabled={!canMove}
              onClick={() => dispatch({ type: 'CYCLE_OPTION', direction: -1 })}>‹</button>
            <div aria-live="polite">
              {path ? <>
                <strong>{path.map(id => cityById(id).name).join(' → ')}</strong>
                <small>支付 {pathEdges(path).map(edge => TICKETS[edge.color].label + '×' + cost).join(' · ')}</small>
              </> : canMove ? '拖动指针选择城市' : '没有可走的路线'}
            </div>
            <button aria-label="下一项" disabled={!canMove}
              onClick={() => dispatch({ type: 'CYCLE_OPTION', direction: 1 })}>›</button>
          </div>
          <button type="button" className="stick" aria-label="拖动方向指针" disabled={!canMove}
            onPointerDown={e => {
              if (held.current !== null) return;
              held.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag(e);
            }}
            onPointerMove={drag} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
            onClick={e => { if (!e.detail) dispatch({type:'CYCLE_OPTION', direction:1}); }}>
            {state.reachableCityIds.map(id => {
              const c = cityById(id);
              const bearing = Math.atan2(c.y-origin.y,c.x-origin.x);
              return <i key={id} className={id === target ? 'lit' : ''} style={{
                left: 50+43*Math.cos(bearing)+'%', top:50+43*Math.sin(bearing)+'%',
              }} />;
            })}
            <span style={{transform:'translate('+offset.x+'px,'+offset.y+'px) rotate('+angle+'rad)'}}>
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path d="M6 7L36 20 6 33 13 20Z" fill="#ffe7a5" stroke="#ffe7a5" strokeLinejoin="round" strokeWidth="2"/>
                <path d="M13 20H34L7 32Z" fill="#d78f39"/>
              </svg>
            </span>
          </button>
          <div className="move-actions">
            <button onClick={() => dispatch({ type: 'STAY' })}>留票停留</button>
            <button className="primary" disabled={!path} onClick={() => dispatch({ type: 'CONFIRM' })}>确认前行</button>
          </div>
        </>
      ) : state.phase === 'awaitRoll' && (
        <button className="roll-now primary" aria-label="掷骰" onClick={() => dispatch({type:'ROLL_DICE'})}>
          <svg viewBox="0 0 80 50" fill="#ffefc3" aria-hidden="true">
            <g transform="rotate(-15 24 27)"><rect x="7" y="10" width="34" height="34" rx="7"/>
              <g fill="#b63420"><circle cx="16" cy="19" r="4"/><circle cx="32" cy="35" r="4"/><circle cx="24" cy="27" r="4"/></g>
            </g>
            <g transform="rotate(13 59 23)"><rect x="43" y="6" width="32" height="32" rx="6"/><circle cx="59" cy="22" r="8" fill="#be391c"/></g>
          </svg>
          掷骰
        </button>
      )}
    </section>
  );
}
