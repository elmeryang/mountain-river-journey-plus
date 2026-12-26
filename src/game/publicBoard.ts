import { visibleQuiz, validQuiz, type QuizView } from './quiz';
import { hasEncounter, type Encounter } from '../data/encounters';
import { scoringCard } from '../data/scoringCards';
import { scoringPoints } from './scoring';
import { findEdge } from '../data/edges';
import { CITY_IDS } from '../data/cities';
import { PIECE_IDS } from '../data/pieces';
import { TICKET_COLORS } from '../data/tickets';
import type { CityId, DiceRoll, GameState, Journey, PieceId, TicketColor } from './types';

export interface PublicBoardState {
  stage: 'setup' | 'playing' | 'settlement';
  players: { id: number; pieceId: PieceId; cityId: CityId }[];
  currentPlayerIndex: number;
  scores: number[];
  introStep: number | null;
  scoringFaceUp: CityId[];
  turnSerial: number;
  winnerIds: number[];
  tickets: TicketColor[];
  dice: DiceRoll | null;
  journey: Journey | null;
  encounter: Encounter | null;
  prize: CityId | null;
  waiting?: number[];
  quiz?: QuizView;
  overview: boolean;
  aim: CityId[];
  preview: CityId[];
}

// Mirror only reachable stops and the route chosen on the handset.
// Never serialize a PlayerState, a destination card or a settlement breakdown.
export function publicBoard(state: GameState, overview = false, introStep: number | null = null): PublicBoardState {
  const award = state.scoringOverlay;
  const currentPlayerIndex = award?.playerId ?? state.currentPlayerIndex;
  const pending = (seat:number) => state.remainingScores?.reduce((sum,card) =>
    sum + ((card.waiting ?? [card.playerId]).includes(seat) ? card.points : 0),0) ?? 0;
  const settled = state.phase === 'settlement' && !award;
  return {
    ...(award?.waiting ? {waiting:[...award.waiting]} : {}),
    ...(state.quiz ? {quiz:visibleQuiz(state.quiz)} : {}),
    overview, prize: award?.cityId ?? null,
    encounter: state.encounter && !award ? {cityId: state.encounter.cityId, outcome: state.encounter.outcome} : null,
    introStep,
    // While playing, even the value of a private destination stays on the handset.
    scores: state.players.map(p => settled
      ? state.settlement?.find(row => row.playerId === p.id)?.total ?? scoringPoints(p)
      : scoringPoints(p) - pending(p.id)),
    aim: state.phase === 'freeMove' || (state.phase === 'awaitMove' && state.routeHints) ? [...state.reachableCityIds] : [],
    preview: (state.phase === 'awaitMove' || state.phase === 'freeMove') && state.selectedPath ? [...state.selectedPath] : [],
    stage: state.phase === 'setup' ? 'setup' : settled ? 'settlement' : 'playing',
    players: state.players.map(({ id, pieceId, cityId }) => ({ id, pieceId, cityId })),
    currentPlayerIndex,
    scoringFaceUp: [...state.scoringFaceUp],
    turnSerial: award && state.phase === 'awaitRoll' ? state.turnSerial - 1 : state.turnSerial,
    winnerIds: settled ? [...state.winnerIds] : [],
    tickets: [...(state.players[currentPlayerIndex]?.hand ?? [])],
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
  const event = b.encounter;
  if (event !== null && (!event || Object.keys(event).length !== 2 || !hasEncounter(event.cityId) ||
    !['good','bad'].includes(event.outcome) || b.stage !== 'playing' ||
    !move || move.playerId !== b.currentPlayerIndex || !Array.isArray(move.path) || move.path.at(-1) !== event.cityId)) return false;
  if ('waiting' in b && (!b.prize || !Array.isArray(b.waiting) || b.waiting[0]!==b.currentPlayerIndex ||
    b.waiting.length>count || new Set(b.waiting).size!==b.waiting.length ||
    !b.waiting.every(i=>index(i) && b.players[i]?.cityId===b.prize))) return false;
  if (b.prize !== null && (!CITY_IDS.includes(b.prize) || !scoringCard(b.prize) || event ||
    b.stage !== 'playing' || (!b.waiting && (!move || move.playerId !== b.currentPlayerIndex ||
    !Array.isArray(move.path) || !move.path.slice(1).includes(b.prize))))) return false;
  if ('quiz' in b && (!b.quiz || !b.prize || !validQuiz(b.quiz,count))) return false;
  return Object.keys(b).length === 16 + Number(!!b.quiz) + Number(!!b.waiting) && (b.introStep === null || [0,1,2].includes(b.introStep)) &&
    Array.isArray(b.scores) && b.scores.length === count &&
    b.scores.every(n => Number.isSafeInteger(n) && n >= 0) && typeof b.overview === 'boolean' &&
    cities(b.aim) && b.aim.length <= CITY_IDS.length &&
    cities(b.preview) && b.preview.length <= CITY_IDS.length &&
    (!b.preview.length || (b.preview.length > 1 && b.preview[0] === b.players[b.currentPlayerIndex]?.cityId &&
      (!b.aim.length || b.aim.includes(b.preview.at(-1)!)) &&
      b.preview.every((id,i) => i === 0 || !!findEdge(b.preview[i-1]!,id)))) &&
    (b.stage === 'setup' ? count === 0 && b.currentPlayerIndex === 0 :
      (b.stage === 'playing' || b.stage === 'settlement') && count >= 2 &&
        count <= PIECE_IDS.length && index(b.currentPlayerIndex)) &&
    Number.isSafeInteger(b.turnSerial) && b.turnSerial >= 0 &&
    b.players.every((p, i) => !!p && Object.keys(p).length === 3 && p.id === i &&
      PIECE_IDS.includes(p.pieceId) && CITY_IDS.includes(p.cityId)) &&
    Array.isArray(b.winnerIds) && b.winnerIds.length <= count && b.winnerIds.every(index) &&
    cities(b.scoringFaceUp) && b.scoringFaceUp.length <= 3 && b.scoringFaceUp.every(id => scoringCard(id)) &&
    Array.isArray(b.tickets) && b.tickets.every(t => TICKET_COLORS.includes(t)) &&
    (dice === null || (!!dice && Object.keys(dice).length === 2 &&
      Array.isArray(dice.faces) && [1,2].includes(dice.faces.length) &&
      dice.faces.every(f => f === 'go' || TICKET_COLORS.includes(f)) &&
      Array.isArray(dice.chosen) && dice.chosen.length === 2 &&
      (dice.faces.length === 2 || dice.chosen[1] === null) &&
      dice.chosen.every(c => c === null || TICKET_COLORS.includes(c)))) &&
    (move === null || (!!move && Object.keys(move).length === 3 && index(move.playerId) &&
      Number.isSafeInteger(move.serial) && move.serial > 0 && cities(move.path) &&
      move.path.length >= 2 && move.path.length <= CITY_IDS.length + 1 &&
      move.path.at(-1) === b.players[move.playerId]?.cityId));
}
