import { WIN_SCORE } from '../game/settlement';
import { pieceById } from '../data/pieces';
import type { GameState } from '../game/types';
import { PieceIcon } from './PieceIcon';

export function SettlementScreen({ state, onRestart }: { state: GameState; onRestart: () => void }) {
  return (
    <main className="settlement" aria-label="结算">
      <h2>山河结算</h2>
      <p>率先抵达自己的目的地，含目的地牌满 {WIN_SCORE} 分获胜</p>
      <div className="score-grid">
        {state.settlement?.map(row => (
          <article key={row.playerId} className={state.winnerIds.includes(row.playerId) ? 'winner' : ''}>
            <b>{state.winnerIds.includes(row.playerId) && '胜者 · '}{row.name}</b>
            <PieceIcon pieceId={row.pieceId} size={88} />
            <strong>{pieceById(row.pieceId).name}</strong>
            <p>风物卡 {row.scoringPoints} 分 · 奇遇 {row.eventPoints} 分</p>
            <p>{row.destinationPoints ? '目的地牌 ＋' + row.destinationPoints + ' 分' : '目的地牌未计分'}</p>
            <em>总分 {row.total}</em>
          </article>
        ))}
      </div>
      <button className="primary" onClick={onRestart}>再来一局</button>
    </main>
  );
}
