import { applyGoChoice, pendingGoIndex, rollTwoDice, ticketsFromDice } from '../../src/game/dice';
import { createScriptedRng, mulberry32, pickOne, shuffle } from '../../src/game/rng';
import {
  cheapestTickets,
  dealInitialHand,
  discardCheapestAtRandom,
  mostExpensiveTickets,
  applyZeroHandSafetyNet,
} from '../../src/game/tickets';
import { handScore } from '../../src/data/tickets';

describe('dice and tickets', () => {
  it('rolls two dice and resolves GO choices', () => {
    const rng = createScriptedRng([0, 0.99]);
    const dice = rollTwoDice(rng);
    expect(dice.faces[1]).toBe('go');
    expect(pendingGoIndex(dice)).toBe(1);
    const chosen = applyGoChoice(dice, 1, 'purple');
    expect(pendingGoIndex(chosen)).toBeNull();
    expect(ticketsFromDice(chosen)[1]).toBe('purple');
  });

  it('scores hands with documented values', () => {
    expect(handScore(['red', 'blue', 'black'])).toBe(8);
    expect(cheapestTickets(['yellow', 'red', 'red'])).toEqual(['red', 'red']);
    expect(mostExpensiveTickets(['green', 'black', 'purple'])).toEqual(['black']);
  });

  it('deals, discards cheapest, and applies zero-hand safety net', () => {
    const rng = mulberry32(7);
    const hand = dealInitialHand(rng, 3);
    expect(hand).toHaveLength(3);
    const discarded = discardCheapestAtRandom(['red', 'black'], () => 0);
    expect(discarded.discarded).toBe('red');
    const rescued = applyZeroHandSafetyNet(
      {
        id: 0,
        name: '旅人一',
        pieceId: 'panda',
        cityId: 'beijing',
        previousCityId: 'beijing',
        destinationId: 'shanghai',
        hand: [],
        scoringCards: [],
        skipNextTurn: false,
        frozenNextTurn: false,
        frozenThisTurn: false,
        halfStepEdgeId: null,
      },
      () => 0,
    );
    expect(rescued.drawn).toBe('red');
    expect(rescued.player.hand).toEqual(['red']);
  });

  it('shuffles and picks deterministically', () => {
    const rng = mulberry32(3);
    expect(shuffle(rng, [1, 2, 3, 4])).toHaveLength(4);
    expect(pickOne(mulberry32(1), ['a', 'b'])).toBeDefined();
  });
});
