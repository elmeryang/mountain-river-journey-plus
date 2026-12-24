import { cityById } from '../data/cities';
import { pieceById } from '../data/pieces';
import type { PublicBoardState } from '../game/publicBoard';
import { PieceIcon } from './PieceIcon';

export function PlayerHud({ state }: { state: Pick<PublicBoardState, 'players' | 'currentPlayerIndex'> }) {
  return (
    <section className="players" aria-label="玩家状态">
      {state.players.map((player, index) => (
        <div key={player.id} className="player" aria-current={index === state.currentPlayerIndex}>
          <PieceIcon pieceId={player.pieceId} size="100%" />
          <div>
            <b>{pieceById(player.pieceId).name}</b>
            <small>{cityById(player.cityId).name}</small>
          </div>
        </div>
      ))}
    </section>
  );
}
