import { useMemo, useState } from 'react';
import { routeChoices } from '../game/movement';
import { cityById } from '../data/cities';
import { TICKETS } from '../data/tickets';
import { pathEdges } from '../game/graph';
import type { CityId, GameAction, GameState, PlayerState } from '../game/types';

interface Props {
  state: Pick<GameState,'phase'|'selectedPath'|'reachableCityIds'>;
  dispatch: (action: GameAction) => void;
  rolling?: boolean;
  player?:PlayerState;
}

function Alternatives({path,player,dispatch}:{path:CityId[];player:PlayerState;dispatch:Props['dispatch']}) {
  const target=path.at(-1)!;
  const [limit,expand]=useState(8);
  const paths=useMemo(()=>routeChoices(player,target,limit+1),[player,target,limit]);
  const pos=paths.findIndex(p=>p.length===path.length && p.every((id,i)=>id===path[i]));
  if (paths.length<2 || pos<0) return null;
  const more=paths.length>limit;
  function change(by:number) {
    if (more && pos+by>=limit) expand(limit+8);
    dispatch({type:'SELECT_ROUTE',path:paths[(pos+by+paths.length)%paths.length]!});
  }
  return <div className="route-switch" role="group" aria-label="可选路线">
    <button type="button" aria-label="上一条路线" disabled={more && pos===0} onClick={()=>change(-1)}>‹</button>
    <div aria-live="polite">
      <b>路线 {pos+1} / {more ? limit+'+' : paths.length}　{path.length-1} 站</b>
      <span key={path.join('/')}>{cityById(path[0]).name}
        {pathEdges(path).map((edge,i)=><span key={edge.id}>
          <i style={{background:TICKETS[edge.color].hex,color:TICKETS[edge.color].ink}}>{TICKETS[edge.color].label}</i>
          {cityById(path[i+1]).name}</span>)}
      </span>
    </div>
    <button type="button" aria-label="下一条路线" onClick={()=>change(1)}>›</button>
  </div>;
}

export function RouteControls({ state, dispatch, rolling, player }: Props) {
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
          {!free && path && player && <Alternatives key={path.at(-1)} path={path} player={player} dispatch={dispatch}/>}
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
