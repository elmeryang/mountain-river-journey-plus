import { cityById } from '../data/cities';
import { handScore } from '../data/tickets';
import { pieceById } from '../data/pieces';
import type { GameState } from '../game/types';
import { PieceIcon } from './PieceIcon';
import { TicketCard } from './TicketCard';

interface Props {
  state: GameState;
}

export function PlayerHud({ state }: Props) {
  const current = state.players[state.currentPlayerIndex];
  return (
    <section className="panel" aria-label="玩家状态">
      <div className="player-strip">
        {state.players.map((player, index) => (
          <div
            key={player.id}
            className={`player-card ${index === state.currentPlayerIndex ? 'active' : ''}`}
          >
            <PieceIcon pieceId={player.pieceId} size={32} />
            <div>
              <div>
                {player.name} · {pieceById(player.pieceId).name}
              </div>
              <small>
                {cityById(player.cityId).name} → {cityById(player.destinationId).name}
              </small>
            </div>
          </div>
        ))}
      </div>
      {current ? (
        <div style={{ marginTop: 10 }}>
          <strong>
            当前：{current.name}
            {current.frozenThisTurn ? ' · 冰冻半步' : ''}
          </strong>
          <div>手牌分数 {handScore(current.hand)}</div>
          <div className="ticket-tray" style={{ marginTop: 8 }}>
            {current.hand.map((color, index) => (
              <TicketCard key={`${color}-${index}`} color={color} compact />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
