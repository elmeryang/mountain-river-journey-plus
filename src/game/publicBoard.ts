import { CITY_IDS } from '../data/cities';
import { PIECE_IDS } from '../data/pieces';
import { TICKET_COLORS } from '../data/tickets';
import type { CityId, DiceRoll, GameState, Journey, PieceId, TicketColor } from './types';

export interface PublicBoardState {
  stage: 'setup' | 'playing' | 'settlement';
  players: { id: number; pieceId: PieceId; cityId: CityId }[];
  currentPlayerIndex: number;
  scoringFaceUp: CityId[];
  turnSerial: number;
  winnerIds: number[];
  tickets: TicketColor[];
  dice: DiceRoll | null;
  journey: Journey | null;
}

// Only the active hand, public draw and confirmed movement belong on TV.
// Never serialize a PlayerState, a route preview or a settlement breakdown.
export function publicBoard(state: GameState): PublicBoardState {
  return {
    stage: state.phase === 'setup' || state.phase === 'settlement' ? state.phase : 'playing',
    players: state.players.map(({ id, pieceId, cityId }) => ({ id, pieceId, cityId })),
    currentPlayerIndex: state.currentPlayerIndex,
    scoringFaceUp: [...state.scoringFaceUp],
    turnSerial: state.turnSerial,
    winnerIds: [...state.winnerIds],
    tickets: [...(state.players[state.currentPlayerIndex]?.hand ?? [])],
    dice: state.dice ? { faces: [...state.dice.faces], chosen: [...state.dice.chosen] } : null,
    journey: state.journey ? {
      playerId: state.journey.playerId, serial: state.journey.serial, path: [...state.journey.path],
    } : null,
  };
}

export function isPublicBoardState(value: unknown): value is PublicBoardState {
  if (!value || typeof value !== 'object') return false;
  const b = value as PublicBoardState;
  if (!Array.isArray(b.players)) return false;
  const count = b.players.length;
  const index = (n: number) => Number.isInteger(n) && n >= 0 && n < count;
  const cities = (ids: CityId[]) => Array.isArray(ids) && ids.every(id => CITY_IDS.includes(id));
  const dice = b.dice;
  const move = b.journey;
  return Object.keys(b).length === 9 &&
    (b.stage === 'setup' ? count === 0 && b.currentPlayerIndex === 0 :
      (b.stage === 'playing' || b.stage === 'settlement') && count >= 2 &&
        count <= PIECE_IDS.length && index(b.currentPlayerIndex)) &&
    Number.isSafeInteger(b.turnSerial) && b.turnSerial >= 0 &&
    b.players.every((p, i) => !!p && Object.keys(p).length === 3 && p.id === i &&
      PIECE_IDS.includes(p.pieceId) && CITY_IDS.includes(p.cityId)) &&
    Array.isArray(b.winnerIds) && b.winnerIds.length <= count && b.winnerIds.every(index) &&
    cities(b.scoringFaceUp) && b.scoringFaceUp.length <= 3 &&
    Array.isArray(b.tickets) && b.tickets.every(t => TICKET_COLORS.includes(t)) &&
    (dice === null || (!!dice && Object.keys(dice).length === 2 &&
      Array.isArray(dice.faces) && dice.faces.length === 2 &&
      dice.faces.every(f => f === 'go' || TICKET_COLORS.includes(f)) &&
      Array.isArray(dice.chosen) && dice.chosen.length === 2 &&
      dice.chosen.every(c => c === null || TICKET_COLORS.includes(c)))) &&
    (move === null || (!!move && Object.keys(move).length === 3 && index(move.playerId) &&
      Number.isSafeInteger(move.serial) && move.serial > 0 && cities(move.path) &&
      move.path.length >= 2 && move.path.length <= CITY_IDS.length + 1 &&
      move.path.at(-1) === b.players[move.playerId]?.cityId));
}
