import { startGame } from '../../src/game/setup';
import { reduceGame } from '../../src/game/reducer';
import { mulberry32 } from '../../src/game/rng';
import type { GameState, PlayerState } from '../../src/game/types';

function withPlayer(state: GameState, patch: Partial<PlayerState>): GameState {
  const players = state.players.map((player, index) =>
    index === 0 ? { ...player, ...patch } : player,
  );
  return { ...state, players, currentPlayerIndex: 0, phase: 'awaitMove' };
}

describe('fixed city events through the reducer', () => {
  const rng = mulberry32(5);

  it('resolves Shanghai bonus, Guangzhou free move, and Xi\'an steal', () => {
    let state = startGame(rng);
    state = withPlayer(state, {
      cityId: 'shanghai',
      previousCityId: 'nanjing',
      destinationId: 'haikou',
      hand: ['red', 'blue'],
    });
    state = { ...state, phase: 'shanghaiBonus' };
    state = reduceGame(state, { type: 'CHOOSE_BONUS_COLOR', color: 'black' }, rng);
    expect(state.players[0]?.hand).toContain('black');

    state = withPlayer(startGame(rng), {
      cityId: 'guangzhou',
      previousCityId: 'changsha',
      destinationId: 'haikou',
    });
    state = {
      ...state,
      phase: 'guangzhouFreeMove',
      reachableCityIds: ['haikou', 'changsha', 'kunming', 'fuzhou'],
    };
    state = reduceGame(state, { type: 'FREE_MOVE', cityId: 'haikou' }, rng);
    expect(state.phase).toBe('settlement');

    state = withPlayer(startGame(rng), {
      cityId: 'xian',
      destinationId: 'haikou',
      hand: ['red'],
    });
    state = { ...state, phase: 'xianSteal' };
    const victimHand = state.players[1]?.hand.length ?? 0;
    state = reduceGame(
      state,
      { type: 'STEAL', opponentId: 1, mostExpensive: true },
      rng,
    );
    expect(state.players[0]?.hand.length).toBeGreaterThan(1);
    expect(state.players[1]?.hand.length).toBeGreaterThan(0);
    expect(victimHand).toBeGreaterThan(0);
  });

  it('applies zero-hand safety net after paying for a move', () => {
    let state = startGame(rng);
    state = withPlayer(state, {
      cityId: 'beijing',
      destinationId: 'haikou',
      hand: ['yellow'],
    });
    state = reduceGame(state, { type: 'SELECT_CITY', cityId: 'xian' }, rng);
    state = reduceGame(state, { type: 'CONFIRM' }, rng);
    expect(state.players[0]?.hand.length).toBeGreaterThan(0);
    expect(state.players[0]?.cityId === 'xian' || state.phase === 'xianSteal').toBe(
      true,
    );
  });

  it('restarts from settlement', () => {
    let state = startGame(rng);
    state = withPlayer(state, {
      cityId: 'zhengzhou',
      destinationId: 'zhengzhou',
      hand: ['blue'],
    });
    state = reduceGame(state, { type: 'SELECT_CITY', cityId: 'beijing' }, rng);
    // destination already reached only on landing; force settlement path
    state = {
      ...state,
      phase: 'settlement',
      settlement: [],
      winnerIds: [0],
    };
    state = reduceGame(state, { type: 'RESTART' }, rng);
    expect(state.phase).toBe('setup');
  });
});
