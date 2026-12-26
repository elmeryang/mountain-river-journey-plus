import { cityById } from '../data/cities';
import { TICKETS } from '../data/tickets';
import { pathEdges } from '../game/graph';
import type { GameAction, GameState } from '../game/types';

interface Props {
  state: Pick<GameState,'phase'|'selectedPath'|'reachableCityIds'>;
  dispatch: (action: GameAction) => void;
  rolling?: boolean;
}

export function RouteControls({ state, dispatch, rolling }: Props) {
  const path = state.selectedPath;
  const free = state.phase === 'freeMove';
  return (
    <section className="route-controls" aria-label="路线选择">
      {rolling ? <b className="throwing">掷骰中…</b> : state.phase === 'awaitMove' || free ? (
        <>
          <span className="route-announcement" aria-live="polite">
            {path && <>{path.map(id => cityById(id).name).join(' → ')} · {path.length-1} 站
              {!free && pathEdges(path).map(edge => TICKETS[edge.color].label + '票').join('、')}</>}
          </span>
          <div className="move-actions">
            {!state.reachableCityIds.length && <small>没有可走的路线</small>}
            <button onClick={() => dispatch({ type: free ? 'SKIP_FREE_MOVE' : 'STAY' })}>
              {free ? '放弃免费一步' : '留票停留'}
            </button>
            <button className="primary" disabled={!path} onClick={() => dispatch({ type:'CONFIRM' })}>
              {free ? '免费前行' : '确认前行'}
            </button>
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
