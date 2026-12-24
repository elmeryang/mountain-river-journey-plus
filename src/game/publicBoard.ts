import { CITY_IDS } from '../data/cities';
import { PIECE_IDS } from '../data/pieces';
import type { CityId, GameState, PieceId } from './types';

export interface PublicBoardState {
  stage: 'setup' | 'playing' | 'settlement';
  players: { id: number; pieceId: PieceId; cityId: CityId }[];
  currentPlayerIndex: number;
  scoringFaceUp: CityId[];
  turnSerial: number;
  winnerIds: number[];
}

// Construct a new allowlisted snapshot at the controller boundary. Never send
// GameState (even if a receiving view would hide the private fields).
export function publicBoard(state: GameState): PublicBoardState {
  return {
    stage: state.phase === 'setup' || state.phase === 'settlement' ? state.phase : 'playing',
    players: state.players.map(({ id, pieceId, cityId }) => ({ id, pieceId, cityId })),
    currentPlayerIndex: state.currentPlayerIndex,
    scoringFaceUp: [...state.scoringFaceUp],
    turnSerial: state.turnSerial,
    winnerIds: [...state.winnerIds],
  };
}

export function isPublicBoardState(value: unknown): value is PublicBoardState {
  if (!value || typeof value !== 'object') return false;
  const board = value as PublicBoardState;
  const count = board.stage === 'setup' ? 0 : PIECE_IDS.length;
  const index = (n: number) => Number.isInteger(n) && n >= 0 && n < PIECE_IDS.length;
  return Object.keys(board).length === 6 &&
    ['setup', 'playing', 'settlement'].includes(board.stage) &&
    Number.isSafeInteger(board.turnSerial) && board.turnSerial >= 0 &&
    index(board.currentPlayerIndex) &&
    Array.isArray(board.players) && board.players.length === count &&
    board.players.every((p, i) => p && Object.keys(p).length === 3 && p.id === i &&
      PIECE_IDS.includes(p.pieceId) && CITY_IDS.includes(p.cityId)) &&
    Array.isArray(board.winnerIds) && board.winnerIds.length <= count && board.winnerIds.every(index) &&
    Array.isArray(board.scoringFaceUp) && board.scoringFaceUp.length <= 3 &&
    board.scoringFaceUp.every(id => CITY_IDS.includes(id));
}
