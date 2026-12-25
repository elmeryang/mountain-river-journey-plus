import { createInitialState, reduceGame, simulateMatch } from '../../src/game/reducer';
import { shortestHops } from '../../src/game/graph';
import { WIN_SCORE, pointsAtDestination } from '../../src/game/settlement';
import { scoringPoints } from '../../src/game/scoring';
import { SCORING_CARDS } from '../../src/data/scoringCards';
import { mulberry32 } from '../../src/game/rng';
import { startGame } from '../../src/game/setup';

describe('reducer and match lifecycle', () => {
  it('starts six players in Beijing with destinations and scoring cards', () => {
    const state = startGame(mulberry32(11));
    expect(new Set(SCORING_CARDS.map(c => c.points))).toEqual(new Set([1,2,3,4]));
    const secrets = new Set(state.players.map(p => p.destinationId));
    for (const id of [...state.scoringFaceUp,...state.scoringDeck]) expect(secrets.has(id)).toBe(false);
    expect(state.players).toHaveLength(6);
    expect(state.players.every((player) => player.cityId === 'beijing')).toBe(true);
    expect(new Set(state.players.map((player) => player.pieceId)).size).toBe(6);
    expect(state.scoringFaceUp).toHaveLength(3);
    expect(state.players.every((player) => player.hand.length === 3)).toBe(true);
  });

  it('rolls, optionally chooses GO, then allows stay or move', () => {
    const rng = mulberry32(21);
    let state = reduceGame(createInitialState(), { type: 'START_GAME' }, rng);
    state = reduceGame(state, { type: 'ROLL_DICE' }, rng);
    if (state.phase === 'chooseGo') {
      state = reduceGame(state, { type: 'CHOOSE_GO_COLOR', color: 'blue' }, rng);
      if (state.phase === 'chooseGo') {
        state = reduceGame(state, { type: 'CHOOSE_GO_COLOR', color: 'green' }, rng);
      }
    }
    expect(state.phase).toBe('awaitMove');
    const stayed = reduceGame(state, { type: 'STAY' }, rng);
    expect(stayed.currentPlayerIndex).toBe(1);
  });

  it('plays a full match until settlement', () => {
    const rng = mulberry32(99);
    const finalState = simulateMatch(rng, (state) => {
      if (state.phase === 'guangzhouFreeMove') {
        return { type: 'SKIP_FREE_MOVE' };
      }
      const player = state.players[state.currentPlayerIndex]!;
      const targets = scoringPoints(player)+pointsAtDestination(player) >= WIN_SCORE
        ? [player.destinationId] : state.scoringFaceUp;
      const distance = (city: typeof player.cityId) => Math.min(...targets.map(t => shortestHops(city,t)));
      const cityId = [...state.reachableCityIds].sort((a,b) => distance(a) - distance(b))[0];
      if (cityId && distance(cityId) < distance(player.cityId)) return { type:'SELECT_CITY',cityId };
      return { type: 'STAY' };
    }, 1200);
    expect(finalState.phase).toBe('settlement');
    expect(finalState.settlement).toHaveLength(6);
    expect(finalState.winnerIds.length).toBeGreaterThan(0);
  });
});
