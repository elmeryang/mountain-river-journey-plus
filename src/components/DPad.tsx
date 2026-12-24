import { cityById } from '../data/cities';
import { TICKETS } from '../data/tickets';
import { pathEdges } from '../game/graph';
import { stepCost } from '../game/movement';
import type { GameAction, GameState } from '../game/types';

interface Props {
  state: GameState;
  dispatch: (action: GameAction) => void;
}

export function DPad({ state, dispatch }: Props) {
  const path = state.selectedPath;
  const cost = stepCost(state.players[state.currentPlayerIndex]!);
  const canMove = state.reachableCityIds.length > 0;
  return (
    <section className="route-controls" aria-label="方向键控制">
      {state.phase === 'awaitMove' ? (
        <>
          <div className="route-picker">
            <button aria-label="上一项" disabled={!canMove}
              onClick={() => dispatch({ type: 'CYCLE_OPTION', direction: -1 })}>‹</button>
            <div aria-live="polite">
              {path ? (
                <>
                  <strong>{path.map(id => cityById(id).name).join(' → ')}</strong>
                  <small>支付 {pathEdges(path).map(edge => TICKETS[edge.color].label + '×' + cost).join(' · ')}</small>
                </>
              ) : canMove ? '点选亮起的城市' : '车票不足，请留票停留'}
            </div>
            <button aria-label="下一项" disabled={!canMove}
              onClick={() => dispatch({ type: 'CYCLE_OPTION', direction: 1 })}>›</button>
          </div>
          <div className="move-actions">
            <button onClick={() => dispatch({ type: 'STAY' })}>留票停留</button>
            <button className="primary" disabled={!path} onClick={() => dispatch({ type: 'CONFIRM' })}>
              确认前行
            </button>
          </div>
        </>
      ) : <p>掷两枚彩骰，领取同色车票</p>}
    </section>
  );
}
