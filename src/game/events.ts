import { TICKETS } from '../data/tickets';
import { applyZeroHandSafetyNet } from './tickets';
import type {
  GameState,
  Notice,
  PlayerState,
  Rng,
  TicketColor,
} from './types';

let noticeSerial = 0;

export function makeNotice(text: string): Notice {
  noticeSerial += 1;
  return { id: `notice-${noticeSerial}`, text };
}

export function resetNoticeSerial(): void {
  noticeSerial = 0;
}

export function applySafetyNetToPlayer(
  player: PlayerState,
  rng: Rng,
  notices: Notice[],
): PlayerState {
  const result = applyZeroHandSafetyNet(player, rng);
  if (result.drawn) {
    notices.push(
      makeNotice(
        `${player.name} 手牌见底，自动补得一张${TICKETS[result.drawn].label}票。`,
      ),
    );
  }
  return result.player;
}

export function applySafetyNetAll(
  players: PlayerState[],
  rng: Rng,
  notices: Notice[],
): PlayerState[] {
  return players.map((player) => applySafetyNetToPlayer(player, rng, notices));
}

export function grantTicket(
  player: PlayerState,
  color: TicketColor,
): PlayerState {
  return { ...player, hand: [...player.hand, color] };
}

export function replacePlayer(state: GameState, player: PlayerState): GameState {
  return {
    ...state,
    players: state.players.map((item) => (item.id === player.id ? player : item)),
  };
}
