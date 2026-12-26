import { cityById } from '../data/cities';
import { edgesFrom, otherEnd } from '../data/edges';
import { TICKETS } from '../data/tickets';
import { pathEdges } from '../game/graph';
import type { GameAction, GameState } from '../game/types';

interface Props {
  state: GameState;
  dispatch: (action: GameAction) => void;
  rolling?: boolean;
}

export function RouteControls({ state, dispatch, rolling }: Props) {
  const player = state.players[state.currentPlayerIndex]!;
  const path = state.selectedPath;
  const canMove = state.reachableCityIds.length > 0;
  const direct = edgesFrom(player.cityId).filter(edge => player.hand.includes(edge.color))
    .map(edge => otherEnd(edge, player.cityId));
  const multiStop = state.routeHints && state.reachableCityIds.some(id => !direct.includes(id));
  return (
    <section className="route-controls" aria-label="路线选择">
      {rolling ? <b className="throwing">掷骰中…</b> : state.phase === 'awaitMove' ? (
        <>
          <div className="route-picker">
            <button aria-label="退一站" disabled={!path}
              onClick={() => dispatch({ type: 'UNDO_STOP' })}>撤回</button>
            <div aria-live="polite">
              {path ? <>
                <strong>{path.map(id => cityById(id).name).join(' → ')}</strong>
                <small>{state.routeMessage ?? <>
                  {path.length - 1} 站 · {pathEdges(path).map(edge => TICKETS[edge.color].label + '×1').join(' · ')}
                  {multiStop && path.length === 2 && ' · 可选更远站'}
                </>}</small>
              </> : !canMove ? '没有可走的路线' : state.routeHints ? <>
                点亮起的站名
                {multiStop && <small>可一次走多站</small>}
              </> : state.routeMessage ?? '点相邻站继续规划'}
            </div>
            <button aria-label="线路提示" aria-pressed={!!state.routeHints} disabled={!canMove}
              onClick={() => dispatch({type:'TOGGLE_HINTS'})}>{state.routeHints ? '自选' : '提示'}</button>
          </div>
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
