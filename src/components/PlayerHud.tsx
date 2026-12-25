import { cityById } from '../data/cities';
import { pieceById } from '../data/pieces';
import type { PublicBoardState } from '../game/publicBoard';
import { PieceIcon } from './PieceIcon';

type Roster = Pick<PublicBoardState, 'players' | 'currentPlayerIndex' | 'scores'>;

export function PlayerHud({ state }: { state: Roster }) {
  return (
    <section className="players" aria-label="玩家状态">
      {state.players.map((player, index) => (
        <div key={player.id} className="player" aria-current={index === state.currentPlayerIndex}>
          <PieceIcon pieceId={player.pieceId} size="100%" />
          <div>
            <b>{pieceById(player.pieceId).name}</b>
            <small>{cityById(player.cityId).name}</small>
          </div>
          <span className="score-medal">{state.scores[index]} 分</span>
        </div>
      ))}
    </section>
  );
}
