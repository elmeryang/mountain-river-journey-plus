import { cityById } from '../data/cities';
import { pieceById } from '../data/pieces';
import type { GameState } from '../game/types';
import { PieceIcon } from './PieceIcon';

interface Props {
  state: GameState;
  onRestart: () => void;
}

export function SettlementScreen({ state, onRestart }: Props) {
  return (
    <section className="panel settlement-screen" aria-label="结算">
      <h1>山河结算</h1>
      <p>
        胜者：
        {state.winnerIds
          .map((id) => state.players.find((player) => player.id === id)?.name)
          .join('、')}
      </p>
      <div className="score-grid">
        {state.settlement?.map((row) => (
          <article key={row.playerId} className="panel">
            <div className="piece-chip">
              <PieceIcon pieceId={row.pieceId} />
              <strong>
                {row.name} · {pieceById(row.pieceId).name}
              </strong>
            </div>
            <p>目的地 {cityById(row.destinationId).name}</p>
            <p>风物卡 {row.scoringPoints}</p>
            <p>手牌 {row.handPoints}</p>
            <p>近京补偿 {row.destinationBonus}</p>
            <p>
              <strong>总分 {row.total}</strong>
            </p>
          </article>
        ))}
      </div>
      <button type="button" className="primary" onClick={onRestart}>
        再来一局
      </button>
    </section>
  );
}
