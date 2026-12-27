import { CITY_IDS, START_CITY_ID } from '../data/cities';
import { PIECES } from '../data/pieces';
import { scoringCard } from '../data/scoringCards';
import { emptyShownFacts } from './facts';
import { hopsFromBeijing } from './graph';
import { pickOne, randInt, shuffle } from './rng';
import type { CityId, GameState, PieceId, PlayerState, Rng } from './types';

export const PLAYER_COUNT = 6;

const PLAYER_NAMES = ['旅人一', '旅人二', '旅人三', '旅人四', '旅人五', '旅人六'];

export function destinationPool(): CityId[] {
  return CITY_IDS.filter((id) => id !== START_CITY_ID && scoringCard(id));
}

export function pickDestinations(rng: Rng): CityId[] {
  const pool = destinationPool();
  const near = shuffle(
    rng,
    pool.filter((id) => hopsFromBeijing(id) <= 2),
  );
  const far = shuffle(
    rng,
    pool.filter((id) => hopsFromBeijing(id) >= 4),
  );
  const mid = shuffle(
    rng,
    pool.filter((id) => {
      const hops = hopsFromBeijing(id);
      return hops === 3;
    }),
  );
  const picked: CityId[] = [];
  const take = (source: CityId[]) => {
    const next = source.find((id) => !picked.includes(id));
    if (next) {
      picked.push(next);
    }
  };
  take(near);
  take(near);
  take(far);
  take(far);
  take(mid);
  take(mid);
  const rest = shuffle(
    rng,
    pool.filter((id) => !picked.includes(id)),
  );
  while (picked.length < PLAYER_COUNT && rest.length > 0) {
    picked.push(rest.shift() as CityId);
  }
  return shuffle(rng, picked).slice(0, PLAYER_COUNT);
}

export function createPlayers(rng: Rng, pieces?: PieceId[]): PlayerState[] {
  const lineup = pieces ?? PIECES.map(p => p.id);
  if (lineup.length < 2 || lineup.length > PLAYER_COUNT || new Set(lineup).size !== lineup.length ||
      lineup.some(id => !PIECES.some(p => p.id === id))) throw new Error('Invalid lineup');
  const destinations = pickDestinations(rng);
  return lineup.map((pieceId, index) => ({
    id: index,
    name: PLAYER_NAMES[index] ?? `旅人${index + 1}`,
    pieceId,
    cityId: START_CITY_ID,
    previousCityId: START_CITY_ID,
    destinationId: destinations[index] as CityId,
    hand: [],
    scoringCards: [],
    skipNextTurn: false,
    eventPoints: 0,
  }));
}

export function createInitialState(): GameState {
  return {
    phase: 'setup',
    encounter: null,
    players: [],
    currentPlayerIndex: 0,
    scoringFaceUp: [],
    scoringDeck: [],
    shownFactIds: emptyShownFacts(CITY_IDS),
    dice: null,
    pendingGoIndex: null,
    selectedPath: null,
    routeHints: true,
    reachableCityIds: [],
    notices: [],
    infoPopup: null,
    scoringOverlay: null,
    settlement: null,
    winnerIds: [],
    turnSerial: 0,
    log: [],
  };
}

// Deal each secret card only once. A new season of public cards may
// repeat collected cities but never the cards still face up or held in secret.
export function dealScoringDeck(rng: Rng, players: PlayerState[], faceUp: CityId[] = []) {
  const held = new Set([...players.map(p => p.destinationId), ...faceUp]);
  return shuffle(rng, CITY_IDS.filter(id => scoringCard(id) && !held.has(id)));
}

export function startGame(rng: Rng, pieces?: PieceId[]): GameState {
  const players = createPlayers(rng, pieces);
  const scoringOrder = dealScoringDeck(rng, players);
  // Only rebalance the opening draw. Keep both the displaced card and the hidden goals intact.
  if (scoringOrder.slice(0, 3).every(id => hopsFromBeijing(id) >= 4)) {
    const nearby = scoringOrder.filter(id => hopsFromBeijing(id) <= 2);
    const replacement = scoringOrder.indexOf(pickOne(rng, nearby));
    const slot = randInt(rng, 3);
    [scoringOrder[slot], scoringOrder[replacement]] = [scoringOrder[replacement]!, scoringOrder[slot]!];
  }
  return {
    ...createInitialState(),
    phase: 'awaitRoll',
    players,
    scoringFaceUp: scoringOrder.slice(0, 3),
    scoringDeck: scoringOrder.slice(3),
    log: ['旅人齐聚北京，山河之旅开始。'],
  };
}
