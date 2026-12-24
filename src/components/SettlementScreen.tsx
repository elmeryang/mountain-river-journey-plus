import { pieceById } from '../data/pieces';
import type { GameState } from '../game/types';
import { PieceIcon } from './PieceIcon';

export function SettlementScreen({ state, onRestart }: { state: GameState; onRestart: () => void }) {
  return (
    <main className="settlement" aria-label="结算">
      <h2>山河结算</h2>
      <div className="score-grid">
        {state.settlement?.map(row => (
          <article key={row.playerId} className={state.winnerIds.includes(row.playerId) ? 'winner' : ''}>
            <b>{state.winnerIds.includes(row.playerId) && '胜者 · '}{row.name}</b>
            <PieceIcon pieceId={row.pieceId} size={88} />
            <strong>{pieceById(row.pieceId).name}</strong>
            <p>风物卡 {row.scoringPoints}　余票 {row.handPoints}</p>
            <p>近京补偿 {row.destinationBonus}</p>
            <em>总分 {row.total}</em>
          </article>
        ))}
      </div>
      <button className="primary" onClick={onRestart}>再来一局</button>
    </main>
  );
}
