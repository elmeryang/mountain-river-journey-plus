import { scoringCard } from '../../src/data/scoringCards';
import { hopsFromBeijing } from '../../src/game/graph';
import { mulberry32 } from '../../src/game/rng';
import { createPlayers, dealScoringDeck, destinationPool, startGame } from '../../src/game/setup';
import { WIN_SCORE } from '../../src/game/settlement';
import type { CityId } from '../../src/game/types';

it('rewards the long trip west without changing island awards or the winning score', () => {
  expect(WIN_SCORE).toBe(16);
  const expected = {
    dunhuang:[4,3], kunming:[5,3], golmud:[5,3], shigatse:[6,4],
    yining:[7,4], hotan:[7,4], kashgar:[8,5], haikou:[5,4], taiwan:[5,4],
  };
  for (const id of Object.keys(expected) as (keyof typeof expected)[]) {
    expect([hopsFromBeijing(id),scoringCard(id)?.points],id).toEqual(expected[id]);
  }
});

it('only swaps one distant opening card when all three are far, preserving the whole deck', () => {
  const distance = new Map(destinationPool().map(id => [id,hopsFromBeijing(id)]));
  const hops = (id:CityId) => distance.get(id)!;
  let swaps=0;
  for (let seed=0;seed<60;seed++) {
    const rng=mulberry32(seed);
    const players=createPlayers(rng);
    const original=dealScoringDeck(rng,players);
    const {scoringFaceUp,scoringDeck}=startGame(mulberry32(seed));
    const order=[...scoringFaceUp,...scoringDeck];
    if (original.slice(0,3).every(id=>hops(id)>=4)) {
      swaps++;
      expect(scoringFaceUp.filter(id=>hops(id)<=2)).toHaveLength(1);
      expect(scoringFaceUp.filter(id=>hops(id)>=4)).toHaveLength(2);
      expect(order.filter((id,i)=>id!==original[i])).toHaveLength(2);
      expect(order.sort()).toEqual(original.sort());
    } else {
      expect(order).toEqual(original);
    }
  }
  expect(swaps).toBeGreaterThan(0);
});
